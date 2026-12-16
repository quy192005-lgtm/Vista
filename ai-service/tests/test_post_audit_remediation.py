import os
import sys
import tempfile
import time
import unittest

os.environ["DISABLE_BACKEND_SYNC"] = "1"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data.loader import derive_destination_tags
from intent.intent_parser import IntentParserEngine
from engine.feedback import FeedbackTracker, feedback_tracker
from api.handlers import handle_plan_request, handle_replan_request


TASK2_ELDERLY_MOBILITY_CASES = [
    ("Đà Nẵng 2 ngày, hôm qua tôi bị đau khớp tay nhẹ", False, False),
    ("Huế 2 ngày, tuần trước bị đau cổ tay khi chơi thể thao", False, False),
    ("Hà Nội 2 ngày, tôi bị đau khớp tay nhưng đi bộ bình thường", False, False),
    ("Đà Nẵng 3 ngày, người khỏe mạnh thích lịch trình thư giãn", False, False),
    ("Phú Quốc 2 ngày, cặp đôi trẻ thích chill nhẹ nhàng", False, False),
    ("Đà Lạt 2 ngày, đi một mình thong thả uống cà phê", False, False),
    ("Nha Trang 2 ngày, hôm qua bị đau vai nhẹ", False, False),
    ("Đà Nẵng 2 ngày, tôi bị đau ngón tay", False, False),
    ("Huế 2 ngày, bạn tôi kể hôm qua đau khớp tay", False, False),
    ("Hà Nội 2 ngày, thích ăn uống và ngắm phố cổ", False, False),
    ("Đà Nẵng 2 ngày với mẹ đau khớp", False, True),
    ("Huế 2 ngày cùng mẹ đau khớp gối", False, True),
    ("Hà Nội 2 ngày với bố khó đi bộ", False, True),
    ("Đà Nẵng 3 ngày không muốn leo cầu thang", False, True),
    ("Huế 2 ngày hạn chế leo bậc thang", False, True),
    ("Hà Nội 2 ngày đi xe lăn", False, True),
    ("TP.HCM 2 ngày có người đi xe lăn cùng đoàn", False, True),
    ("Đà Nẵng 2 ngày, tránh leo núi và ít đi bộ", False, True),
    ("Huế 2 ngày, tôi bị đau chân nên ưu tiên ít đi bộ", False, True),
    ("Đà Lạt 2 ngày, chân yếu nên không leo dốc", False, True),
    ("Đà Nẵng 3 ngày đi cùng bố mẹ lớn tuổi", True, False),
    ("Huế 2 ngày đưa ông bà đi tham quan", True, False),
    ("Hà Nội 3 ngày cùng người cao tuổi", True, False),
    ("Nha Trang 2 ngày có người già đi cùng", True, False),
    ("Hạ Long 2 ngày đi cùng ba mẹ lớn tuổi", True, False),
    ("Đà Nẵng 2 ngày gia đình có phụ huynh cao tuổi", True, False),
    ("Huế 2 ngày đưa mẹ già đi lễ chùa", True, False),
    ("Hà Nội 2 ngày cùng cha mẹ và 2 con", True, False),
    ("Phú Quốc 3 ngày có ông bà nội đi cùng", True, False),
    ("Đà Nẵng 2 ngày cùng bác lớn tuổi khó đi bộ", True, True),
]


class TestPostAuditRemediation(unittest.TestCase):
    def setUp(self):
        feedback_tracker.reset()

    def test_task1_planner_ui_has_session_id_wiring(self):
        planner_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "web", "src", "app", "planner", "page.tsx")
        )
        with open(planner_path, "r", encoding="utf-8") as f:
            src = f.read()
        self.assertIn("plannerSessionId", src)
        self.assertIn("vista_planner_session_id", src)
        self.assertIn("resetPlannerSession", src)
        self.assertIn("sessionId: activeSessionId", src)
        self.assertIn("sessionId: plannerSessionId", src)

    def test_task2_30_elderly_and_mobility_cases(self):
        self.assertEqual(len(TASK2_ELDERLY_MOBILITY_CASES), 30)
        for prompt, exp_elderly, exp_mobility in TASK2_ELDERLY_MOBILITY_CASES:
            res = IntentParserEngine.parse_intent(prompt)
            self.assertEqual(
                res["has_elderly"],
                exp_elderly,
                f"has_elderly mismatch for '{prompt}': got {res['has_elderly']}, expected {exp_elderly}",
            )
            has_mob = len(res.get("mobility_constraints") or []) > 0
            self.assertEqual(
                has_mob,
                exp_mobility,
                f"mobility_constraints mismatch for '{prompt}': got {res.get('mobility_constraints')}",
            )

    def test_task4_evidence_based_tags_no_false_ac(self):
        tags_museum, src_m = derive_destination_tags("Bảo tàng Chăm", "Bảo tàng", "Trưng bày điêu khắc", "INDOOR", "LIGHT")
        self.assertNotIn("máy lạnh", tags_museum)
        self.assertNotIn("mát mẻ", tags_museum)
        self.assertEqual(src_m, "INFERRED")

        tags_ac, src_ac = derive_destination_tags("Nhà hàng X", "Ẩm thực", "Không gian sạch sẽ có máy lạnh", "INDOOR", "LIGHT")
        self.assertIn("máy lạnh", tags_ac)
        self.assertEqual(src_ac, "INFERRED")

    def test_task6_10_provinces_full_day_and_early_end_warning(self):
        provinces = [
            "Đà Nẵng", "Hà Nội", "TP. Hồ Chí Minh", "Thừa Thiên Huế", "Lâm Đồng",
            "Khánh Hòa", "Kiên Giang", "Quảng Ninh", "Ninh Bình", "Lào Cai",
        ]
        for prov in provinces:
            st, plan = handle_plan_request({"destination": prov, "days": 1, "people": 2, "pace": "MODERATE"})
            self.assertEqual(st, 200)
            acts = plan["days"][0]["activities"]
            self.assertEqual(len(acts), len({a["destination_id"] for a in acts}), f"Duplicate stop in {prov}")
            has_eve = any(a["time_slot"] == "EVENING" for a in acts)
            if not has_eve and acts and acts[-1]["end_time"] < "17:30":
                self.assertTrue(
                    any("buổi tối" in w.lower() or "kết thúc lúc" in w.lower() for w in plan.get("warnings", [])),
                    f"{prov} ended at {acts[-1]['end_time']} without evening stop and without warning!",
                )

    def test_task7_persistent_time_decayed_session_isolated_feedback(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            store_file = os.path.join(tmpdir, "fb.json")
            ft1 = FeedbackTracker(store_path=store_file)

            # Single session rejection must NOT penalize another session
            ft1.record_rejection("dest-x", province="Đà Nẵng", reason="USER_REPLACED", session_id="sess-A")
            self.assertLess(ft1.get_penalty("dest-x", session_id="sess-A"), 0.0)
            self.assertEqual(ft1.get_penalty("dest-x", session_id="sess-B"), 0.0)

            # Missing photo must NOT penalize
            ft1.record_rejection("dest-no-img", province="Đà Nẵng", reason="MISSING_PHOTO", session_id="sess-A")
            self.assertEqual(ft1.get_penalty("dest-no-img", session_id="sess-A"), 0.0)

            # Second distinct session -> persisted across restart
            ft1.record_rejection("dest-x", province="Đà Nẵng", reason="USER_DROPPED", session_id="sess-B")
            ft_restarted = FeedbackTracker(store_path=store_file)
            p_now = ft_restarted.get_penalty("dest-x", session_id="sess-C")
            self.assertLess(p_now, 0.0)
            self.assertGreaterEqual(p_now, -20.0)

            # Time-decay check after 28 days (2 half-lives -> ~25%)
            p_decayed = ft_restarted.get_penalty("dest-x", session_id="sess-C", now_ts=time.time() + 28 * 86400)
            self.assertGreater(p_decayed, p_now)

        # Verify replanner hooks feedback_tracker
        st, plan = handle_plan_request({"destination": "Đà Nẵng", "days": 2, "people": 2})
        self.assertEqual(st, 200)
        st_r, _ = handle_replan_request({
            "session_id": "replan-fb-sess",
            "plan": plan,
            "instruction": "Ngày 1 đổi 1 điểm sang quán cà phê",
            "constraints": {"target_day": 1},
        })
        self.assertEqual(st_r, 200)


if __name__ == "__main__":
    unittest.main()
