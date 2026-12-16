import os
import sys
import unittest

os.environ["DISABLE_BACKEND_SYNC"] = "1"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data.loader import data_loader
from intent.intent_parser import IntentParserEngine
from retrieval.hybrid_retriever import HybridRetriever
from engine.timeline import DailyTimelineEngine
from models.constraints import UserConstraints
from api.handlers import handle_plan_request, handle_replan_request


CAFE_PHRASINGS_20 = [
    "café",
    "cà phê",
    "quán cà phê",
    "cafe view đẹp",
    "cafe biển",
    "cafe yên tĩnh",
    "cafe check-in",
    "tiệm cà phê",
    "uống cà phê",
    "coffee",
    "roastery",
    "tiệm trà",
    "cà phê trứng",
    "cafe phố cổ",
    "cafe ngắm hoàng hôn",
    "muốn đi cafe",
    "ghé quán cà phê",
    "thích cà phê",
    "cà phê thư giãn",
    "cafe chill",
]


class TestThreeCriticalFixes(unittest.TestCase):
    def test_bug1_cafe_20_vietnamese_phrasings(self):
        for phrase in CAFE_PHRASINGS_20:
            parsed = IntentParserEngine.parse_intent(f"Du lịch Hà Nội 2 ngày thích {phrase}")
            self.assertIn(
                "cà phê",
                parsed["interests"],
                f"Intent parser did not extract 'cà phê' for phrasing: {phrase}",
            )
            hits = HybridRetriever.search(province="Hà Nội", query=phrase, limit=5)
            self.assertTrue(
                len(hits) > 0,
                f"HybridRetriever found 0 results in Hà Nội for cafe phrasing: {phrase}",
            )

    def test_bug1_cafe_gap_warning_when_province_has_no_cafes(self):
        # In offline CSV/OSM, Thừa Thiên Huế has 0 cafes; system must NOT fabricate fake cafes and must warn.
        st, plan = handle_plan_request({
            "destination": "Thừa Thiên Huế",
            "days": 2,
            "people": 2,
            "interests": ["cà phê"],
        })
        self.assertEqual(st, 200)
        self.assertTrue(
            any("cà phê" in w.lower() for w in plan.get("warnings", [])),
            f"Expected transparent cafe data-gap warning, got: {plan.get('warnings')}",
        )

    def test_bug1_replan_add_cafe_in_hanoi(self):
        st, plan = handle_plan_request({
            "destination": "Hà Nội",
            "days": 2,
            "people": 2,
            "interests": ["văn hóa"],
        })
        self.assertEqual(st, 200)
        st_r, replanned = handle_replan_request({
            "plan": plan,
            "instruction": "Ngày 1 đổi 1 điểm sang quán cà phê",
            "constraints": {"target_day": 1},
        })
        self.assertEqual(st_r, 200)
        self.assertIn("days", replanned)

    def test_bug2_half_day_vs_full_day_and_overnight_slots(self):
        # 1. Half-day morning only
        c_half = UserConstraints(destination_province="Đà Nẵng", total_days=1, custom_notes="chỉ buổi sáng")
        self.assertEqual(DailyTimelineEngine.get_day_slot_names(1, c_half), ["MORNING"])

        # 2. Full-day 1 day (default no early departure) -> must include AFTERNOON & EVENING
        c_full1 = UserConstraints(destination_province="Đà Nẵng", total_days=1)
        slots_1d = DailyTimelineEngine.get_day_slot_names(1, c_full1)
        self.assertIn("MORNING", slots_1d)
        self.assertIn("NOON", slots_1d)
        self.assertIn("AFTERNOON", slots_1d)
        self.assertIn("EVENING", slots_1d)

        # 3. 2 days 1 night even with RELAXED pace -> Day 1 overnight must include EVENING
        c_2d1n = UserConstraints(destination_province="Đà Nẵng", total_days=2, pace="RELAXED")
        slots_d1 = DailyTimelineEngine.get_day_slot_names(1, c_2d1n)
        self.assertEqual(slots_d1, ["MORNING", "NOON", "AFTERNOON", "EVENING"])

        # 4. E2E 1-day, 2-day 1-night, 3-day 2-night plans in Đà Nẵng include afternoon/evening activities
        for days in (1, 2, 3):
            st, plan = handle_plan_request({
                "destination": "Đà Nẵng",
                "days": days,
                "people": 2,
                "pace": "MODERATE",
            })
            self.assertEqual(st, 200)
            self.assertEqual(len(plan["days"]), days)
            d1_slots = [a["time_slot"] for a in plan["days"][0]["activities"]]
            self.assertTrue(
                any(s in ("AFTERNOON", "EVENING") for s in d1_slots),
                f"Day 1 ({days}d) stopped after noon! Slots: {d1_slots}",
            )

    def test_bug3_admin_photo_url_propagated_and_cleared_in_ai_response(self):
        dn = data_loader.get_by_province("Đà Nẵng")
        self.assertTrue(len(dn) > 0)
        target = dn[0]
        orig_photo = target.photo_url
        try:
            test_url = "https://example.com/admin-updated-photo-123.jpg"
            target.photo_url = test_url
            st, plan = handle_plan_request({
                "destination": "Đà Nẵng",
                "days": 1,
                "people": 2,
                "must_visit_ids": [target.id],
            })
            self.assertEqual(st, 200)
            all_acts = [a for d in plan["days"] for a in d["activities"]]
            matched = next((a for a in all_acts if a["destination_id"] == target.id), None)
            self.assertIsNotNone(matched)
            self.assertEqual(matched.get("photo_url"), test_url)

            # Test clearing photo in Admin -> empty string propagated (no stale photo)
            target.photo_url = ""
            st2, plan2 = handle_plan_request({
                "destination": "Đà Nẵng",
                "days": 1,
                "people": 2,
                "must_visit_ids": [target.id],
            })
            self.assertEqual(st2, 200)
            all_acts2 = [a for d in plan2["days"] for a in d["activities"]]
            matched2 = next((a for a in all_acts2 if a["destination_id"] == target.id), None)
            self.assertIsNotNone(matched2)
            self.assertEqual(matched2.get("photo_url"), "")
        finally:
            target.photo_url = orig_photo


if __name__ == "__main__":
    unittest.main()
