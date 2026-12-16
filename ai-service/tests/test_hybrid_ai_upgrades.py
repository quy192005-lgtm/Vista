import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
os.environ["DISABLE_BACKEND_SYNC"] = "1"

from intent.intent_parser import IntentParserEngine
from intent.context_manager import ConversationContextManager
from rag_engine import rag_engine
from api.handlers import handle_plan_request, handle_parse_intent_request


class TestHybridAiUpgrades(unittest.TestCase):
    def test_structured_intent_schema_fields(self):
        parsed = IntentParserEngine.parse_intent(
            "Tôi muốn đi Đà Nẵng 3 ngày cùng bố mẹ, ngân sách 5 triệu, không đi chùa"
        )
        self.assertEqual(parsed["destination"], "Đà Nẵng")
        self.assertIn("structured_intent", parsed)
        si = parsed["structured_intent"]
        self.assertEqual(si["hard_constraints"]["destination"], "Đà Nẵng")
        self.assertTrue(si["hard_constraints"]["has_elderly"])
        self.assertIn("tâm linh", si["negative_constraints"]["must_avoid"])

    def test_multi_turn_conversation_context(self):
        mgr = ConversationContextManager()
        sid = "test-session-5turns"
        t1 = mgr.merge_turn(sid, IntentParserEngine.parse_intent("Tôi muốn du lịch Đà Nẵng 3 ngày."))
        self.assertEqual(t1["destination"], "Đà Nẵng")
        self.assertEqual(t1["total_days"], 3)

        t2 = mgr.merge_turn(sid, IntentParserEngine.parse_intent("Ngân sách khoảng 5 triệu."))
        self.assertEqual(t2["destination"], "Đà Nẵng")
        self.assertEqual(t2["max_total_budget_vnd"], 5000000)

        t3 = mgr.merge_turn(sid, IntentParserEngine.parse_intent("Tôi đi cùng bố mẹ."))
        self.assertTrue(t3["has_elderly"])

        t4 = mgr.merge_turn(sid, IntentParserEngine.parse_intent("Không đi chùa."))
        self.assertIn("tâm linh", t4["must_avoid"])

        t5 = mgr.merge_turn(
            sid,
            IntentParserEngine.parse_intent("Thêm quán cà phê đẹp."),
            current_plan={"destination_province": "Đà Nẵng"},
        )
        self.assertEqual(t5["turn_count"], 5)
        self.assertEqual(t5["destination"], "Đà Nẵng")
        self.assertTrue(t5["has_elderly"])
        self.assertIn("tâm linh", t5["must_avoid"])
        self.assertEqual(t5["action_mode"], "PARTIAL_REPLAN")

    def test_hybrid_retrieval_unaccented_and_avoid(self):
        res = rag_engine.search_destinations("Thừa Thiên Huế", "bun bo hue", limit=5)
        names = [r["name"] for r in res]
        self.assertTrue(any("Bún bò Huế" in n for n in names))

        no_temple = rag_engine.search_destinations(
            "Thừa Thiên Huế", "chua", limit=10, must_avoid=["chùa"]
        )
        self.assertFalse(any("chùa" in r["name"].lower() for r in no_temple))

    def test_unified_handlers(self):
        code, payload = handle_parse_intent_request(
            {"prompt": "Đi Huế 2 ngày ăn đặc sản", "session_id": "s-handler-1"}
        )
        self.assertEqual(code, 200)
        self.assertEqual(payload["destination"], "Thừa Thiên Huế")

        p_code, p_body = handle_plan_request(
            {"destination": "Đà Nẵng", "days": 2, "people": 2, "interests": ["Biển & Nghỉ dưỡng"]}
        )
        self.assertEqual(p_code, 200)
        self.assertEqual(len(p_body["days"]), 2)


if __name__ == "__main__":
    unittest.main()
