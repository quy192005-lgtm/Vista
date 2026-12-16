import os
import sys
import unittest
from unittest.mock import patch

os.environ["DISABLE_BACKEND_SYNC"] = "1"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data.loader import data_loader
from intent.intent_parser import IntentParserEngine
from retrieval.hybrid_retriever import HybridRetriever
from engine.scoring import DestinationScoringEngine
from engine.feedback import feedback_tracker
from models.constraints import UserConstraints
from api.handlers import (
    handle_plan_request,
    handle_replan_request,
    handle_parse_intent_request,
)
import config


COMPLEX_VIETNAMESE_PROMPTS_30 = [
    "Đà Nẵng 3 ngày cho gia đình có mẹ bị đau khớp, hạn chế leo bậc, không đi chùa",
    "Huế 2 ngày 1 đêm cùng bố mẹ lớn tuổi, trưa ăn nhẹ chỗ máy lạnh, chiều yên tĩnh",
    "Hà Nội 3 ngày 2 người thích hoài cổ, cà phê trứng, tránh ồn ào bar pub",
    "Phú Quốc 3 ngày cặp đôi thích ngắm hoàng hôn, cafe view biển, ngân sách 8 triệu",
    "Đà Lạt 2 ngày đi một mình thích cafe yên tĩnh và check-in sống ảo, không leo núi",
    "TP.HCM 2 ngày 4 người thích ẩm thực đường phố, tối dạo phố đi bộ, mỗi người 1.5 triệu",
    "Nha Trang 3 ngày có 2 bé nhỏ, thích biển và công viên giải trí, đi nhẹ nhàng",
    "Hạ Long 2 ngày cùng ông bà, không đi bộ nhiều, thích ngắm cảnh vịnh",
    "Ninh Bình 2 ngày 2 người thích thiên nhiên sinh thái, không đi chùa",
    "Sa Pa 3 ngày thích khám phá núi rừng, chụp ảnh nghệ thuật, ngân sách 6 triệu",
    "Đà Nẵng 2 ngày chỉ buổi sáng đi biển, chiều ngồi cafe view đẹp",
    "Huế 3 ngày thích di sản cố đô, buổi trưa ăn bún bò, không ăn hải sản",
    "Hà Nội 2 ngày cuối tuần thích bảo tàng, phố cổ, quán cà phê yên tĩnh",
    "Đà Nẵng 4 ngày gia đình 5 người ngân sách tổng 12 triệu, có trẻ em",
    "Quy Nhơn 3 ngày cặp đôi thích biển và nghỉ dưỡng, tránh chợ đêm",
    "Vũng Tàu 2 ngày 2 người thích hải sản và cafe hướng biển, đi tiết kiệm",
    "Cần Thơ 2 ngày cùng bố mẹ, thích chợ nổi và miệt vườn, ít bậc thang",
    "Hội An 2 ngày thích phố cổ hoài cổ và quán cà phê yên tĩnh buổi chiều",
    "Đà Nẵng 2 ngày thích ẩm thực địa phương, không thích bảo tàng",
    "Huế 2 ngày đi nhẹ nhàng vì mẹ đau chân, thích ăn đặc sản và ngắm sông",
    "Hà Nội 1 ngày cho 2 người, sáng văn hóa, trưa ẩm thực, chiều cà phê",
    "TP.HCM 1 ngày cho cặp đôi, thích check-in và nhà hàng sang trọng",
    "Đà Lạt 3 ngày gia đình có trẻ nhỏ, thích vườn hoa và cafe chill",
    "Phú Quốc 4 ngày nhóm 4 bạn trẻ thích vui chơi, biển và hải sản",
    "Nha Trang 2 ngày đi một mình, ngân sách 3 triệu, thích cafe và biển",
    "Đà Nẵng 3 ngày hạng cao cấp, thích resort, spa, nhà hàng và ngắm hoàng hôn",
    "Huế 2 ngày 2 người thích chụp ảnh nghệ thuật, lăng tẩm và chè Huế",
    "Hà Nội 3 ngày cùng người lớn tuổi, tránh đi bộ nhiều và tránh chợ đông đúc",
    "Đà Nẵng 2 ngày thích công viên giải trí và ẩm thực, không đi biển",
    "Hạ Long 3 ngày gia đình 4 người, thích nghỉ dưỡng và du thuyền vịnh",
]


class TestIntelligenceRoadmap(unittest.TestCase):
    def setUp(self):
        feedback_tracker.reset()

    def test_stage1_30_complex_prompts_and_hybrid_llm_validator(self):
        self.assertEqual(len(COMPLEX_VIETNAMESE_PROMPTS_30), 30)
        for p in COMPLEX_VIETNAMESE_PROMPTS_30:
            res = IntentParserEngine.parse_intent(p)
            self.assertIn("structured_intent", res)
            self.assertTrue(res.get("destination"), f"Missing destination for: {p}")
            self.assertIn(res.get("intent_source"), ("DETERMINISTIC_FALLBACK", "HYBRID_LLM"))

        # Implicit mobility / health phrase detection (without assuming elderly age)
        mobility_res = IntentParserEngine.parse_intent(
            "Đi Huế 2 ngày với mẹ bị đau khớp nên hạn chế leo bậc, trưa ăn chỗ máy lạnh"
        )
        self.assertFalse(mobility_res["has_elderly"])
        self.assertIn("light_walking", mobility_res["mobility_constraints"])
        self.assertEqual(mobility_res["pace"], "RELAXED")
        self.assertIn("máy lạnh", mobility_res["structured_intent"]["soft_preferences"]["desired_experiences"])

        # Mocked LLM path preserves validator safety and updates structured_intent
        with patch.object(config, "get_ordered_llm_keys", return_value=["mock-key"]), \
             patch.object(config, "LLM_BASE_URL", "https://mock.local"), \
             patch("services.gemini_client.call_gemini_json", return_value={
                 "destination": "Đà Nẵng",
                 "total_days": 3,
                 "people_count": 4,
                 "has_elderly": True,
                 "interests": ["cà phê", "ẩm thực"],
                 "must_avoid": ["chùa"],
                 "extracted_notes": "Parsed by mock LLM",
             }):
            llm_res = IntentParserEngine.parse_intent("Cho gia đình 4 người đi Đà Nẵng 3 ngày với mẹ")
            self.assertEqual(llm_res.get("intent_source"), "HYBRID_LLM")
            self.assertEqual(llm_res["destination"], "Đà Nẵng")
            self.assertTrue(llm_res["has_elderly"])
            self.assertEqual(llm_res["structured_intent"]["hard_constraints"]["days"], 3)

    def test_stage2_multi_turn_session_context_across_handlers(self):
        sid = "roadmap-5turn-session"
        st1, p1 = handle_parse_intent_request({
            "session_id": sid,
            "prompt": "Tôi muốn đi Đà Nẵng 2 ngày cùng bố mẹ lớn tuổi",
        })
        self.assertEqual(st1, 200)
        self.assertTrue(p1["has_elderly"])

        st2, p2 = handle_parse_intent_request({
            "session_id": sid,
            "prompt": "Không đi chùa",
        })
        self.assertEqual(st2, 200)
        self.assertEqual(p2["destination"], "Đà Nẵng")
        self.assertTrue(p2["has_elderly"])
        self.assertIn("tâm linh", p2["must_avoid"])

        st_plan, plan = handle_plan_request({
            "session_id": sid,
            "destination": "Đà Nẵng",
            "days": 2,
            "people": 3,
        })
        self.assertEqual(st_plan, 200)
        self.assertEqual(plan.get("session_id"), sid)
        for d in plan["days"]:
            for a in d["activities"]:
                self.assertNotIn("chùa", a["destination_name"].lower())

        st_rep, rep = handle_replan_request({
            "session_id": sid,
            "plan": plan,
            "instruction": "Ngày 1 đổi 1 điểm sang quán cà phê",
            "constraints": {"target_day": 1},
        })
        self.assertEqual(st_rep, 200)
        self.assertEqual(rep.get("session_id"), sid)

    def test_stage3_semantic_search_with_hard_filters(self):
        for prov, q in [
            ("Đà Nẵng", "chỗ ngồi thư giãn ngắm sông buổi chiều"),
            ("Thừa Thiên Huế", "không gian hoài cổ chụp hình"),
            ("Hà Nội", "quán cà phê yên tĩnh phố cổ"),
        ]:
            hits = HybridRetriever.search(
                province=prov,
                query=q,
                must_avoid=["chùa"],
                has_elderly=True,
                limit=5,
            )
            self.assertTrue(len(hits) > 0, f"Expected semantic hits in {prov} for '{q}'")
            for h in hits:
                self.assertNotIn("chùa", h["name"].lower())
                self.assertNotEqual(h["walking_load"], "STRENUOUS")

    def test_stage4_and_stage5_tags_and_feedback_loop(self):
        dn = data_loader.get_by_province("Đà Nẵng")
        self.assertTrue(len(dn) > 0)
        sample = dn[0]
        self.assertIsInstance(sample.tags, list)

        constraints = UserConstraints(
            destination_province="Đà Nẵng",
            total_days=2,
            people_count=2,
            custom_notes="ưu tiên nơi ít đi bộ và trong nhà",
        )
        base_score, _ = DestinationScoringEngine.calculate_score_with_explanation(
            sample, constraints, "MORNING"
        )
        feedback_tracker.record_rejection(sample.id, province="Đà Nẵng", reason="USER_REJECTED", session_id="s1")
        feedback_tracker.record_rejection(sample.id, province="Đà Nẵng", reason="USER_REJECTED", session_id="s2")
        penalized_score, reasons = DestinationScoringEngine.calculate_score_with_explanation(
            sample, constraints, "MORNING"
        )
        self.assertLess(penalized_score, base_score)
        self.assertTrue(any("phản hồi" in r.lower() for r in reasons))
        feedback_tracker.reset()


if __name__ == "__main__":
    unittest.main()
