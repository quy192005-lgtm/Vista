import os
import sys
import unittest

os.environ["DISABLE_BACKEND_SYNC"] = "1"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data.loader import data_loader
from intent.intent_parser import IntentParserEngine
from intent.context_manager import ConversationContextManager
from retrieval.hybrid_retriever import HybridRetriever
from engine.scoring import DestinationScoringEngine
from models.constraints import UserConstraints
from verifier.checker import PlanVerifier
from api.handlers import (
    handle_plan_request,
    handle_parse_intent_request,
    handle_replan_request,
)
import standalone_server

try:
    import main as main_app
except ModuleNotFoundError:
    main_app = None


PROVINCES_10 = [
    "Đà Nẵng",
    "Thừa Thiên Huế",
    "Hà Nội",
    "TP. Hồ Chí Minh",
    "Lâm Đồng",
    "Khánh Hòa",
    "Kiên Giang",
    "Quảng Ninh",
    "Ninh Bình",
    "Lào Cai",
]

SCENARIO_TEMPLATES = [
    ("simple", "Du lịch {prov} 2 ngày 2 người"),
    ("multi_cond", "Đi {prov} 3 ngày cùng gia đình, thích ẩm thực và văn hóa, ngân sách 6 triệu"),
    ("total_budget", "Lịch trình {prov} 2 ngày cho 2 người tổng ngân sách 4 triệu"),
    ("per_person_budget", "Đi {prov} 3 ngày 2 người, ngân sách mỗi người 2 triệu"),
    ("elderly", "Du lịch {prov} 2 ngày cùng bố mẹ lớn tuổi, đi nhẹ nhàng, tránh leo núi"),
    ("children", "Chuyến đi {prov} 2 ngày cho gia đình có trẻ em, thích vui chơi sinh thái"),
    ("solo", "Đi {prov} một mình 2 ngày thích cà phê và check-in"),
    ("avoid_temple", "Đi {prov} 2 ngày 2 người không đi chùa, thích biển và ẩm thực"),
    ("multi_interest", "Khám phá {prov} 3 ngày thích thiên nhiên, văn hóa, ẩm thực và cà phê"),
    ("relaxed_pace", "Nghỉ dưỡng {prov} 2 ngày thong thả, ít di chuyển, hạng tiêu chuẩn"),
]


class TestE2E100Scenarios(unittest.TestCase):
    def test_phase1_data_integrity_and_provenance(self):
        report = data_loader.validate_dataset()
        self.assertGreater(report["total"], 2000)
        self.assertIn("verification_breakdown", report)
        self.assertIn("near_duplicate_names", report)
        self.assertIn("avg_data_confidence", report)

        for d in data_loader.destinations[:200]:
            if d.auto_classified:
                self.assertNotEqual(d.verification_status, "VERIFIED")
            self.assertGreaterEqual(d.data_confidence, 0.05)
            self.assertLessEqual(d.data_confidence, 1.0)

    def test_phase2_recommendation_explanation_and_hard_guard(self):
        dn_dests = data_loader.get_by_province("Đà Nẵng")
        self.assertTrue(len(dn_dests) > 0)
        constraints = UserConstraints(
            destination_province="Đà Nẵng",
            total_days=2,
            people_count=2,
            interests=["ẩm thực"],
            must_avoid=["chùa"],
            has_elderly=True,
        )
        temple = next((d for d in dn_dests if "chùa" in d.name.lower()), None)
        if temple:
            score, reasons = DestinationScoringEngine.calculate_score_with_explanation(
                temple, constraints, "MORNING", reference_coords=(16.0544, 108.2022)
            )
            self.assertLessEqual(score, -1000.0)
            self.assertTrue(any("VI PHẠM" in r for r in reasons))

        food = next((d for d in dn_dests if "ẩm thực" in d.category.lower() or "ăn" in d.category.lower()), dn_dests[0])
        score_f, reasons_f = DestinationScoringEngine.calculate_score_with_explanation(
            food, constraints, "NOON", reference_coords=(16.0544, 108.2022)
        )
        self.assertIsInstance(score_f, float)
        self.assertTrue(len(reasons_f) >= 1)

    def test_phase4_structured_verification_error_warning_info(self):
        from engine.planner import VistaMasterPlanner
        plan_obj = VistaMasterPlanner.generate_plan(
            UserConstraints(destination_province="Đà Nẵng", total_days=2, people_count=2)
        )
        # Check verify_structured directly on a mismatched constraint to confirm ERROR blocking
        wrong_constraints = UserConstraints(destination_province="Hà Nội", total_days=5, people_count=4)
        ver = PlanVerifier.verify_structured(plan_obj, wrong_constraints)
        self.assertFalse(ver["passed"])
        codes = {e["code"] for e in ver["errors"]}
        self.assertIn("ERR_PROVINCE_MISMATCH", codes)
        self.assertIn("ERR_DAYS_MISMATCH", codes)
        self.assertIn("ERR_PEOPLE_MISMATCH", codes)
        self.assertTrue(len(ver["info"]) >= 1)

    def test_phase5_100_vietnamese_scenarios_e2e_and_contract(self):
        scenario_count = 0
        passed_scenarios = 0

        for prov in PROVINCES_10:
            for kind, tmpl in SCENARIO_TEMPLATES:
                scenario_count += 1
                prompt = tmpl.format(prov=prov)

                # 1. Intent + Structured Intent
                st_intent, parsed = handle_parse_intent_request({"prompt": prompt})
                self.assertEqual(st_intent, 200)
                self.assertIn("structured_intent", parsed)
                self.assertEqual(parsed["destination"], prov)

                # 2. Context retention check
                mgr = ConversationContextManager()
                ctx = mgr.merge_turn(f"s-{scenario_count}", parsed)
                self.assertEqual(ctx["destination"], prov)

                # 3. Hybrid Retrieval
                hits = HybridRetriever.search(
                    query=prompt,
                    province=prov,
                    must_avoid=parsed.get("must_avoid") or [],
                    has_elderly=bool(parsed.get("has_elderly")),
                    limit=5,
                )
                self.assertIsInstance(hits, list)

                # 4. Planning via unified handler (shared by main.py & standalone_server.py)
                plan_req = {
                    "destination": parsed["destination"],
                    "days": parsed.get("total_days") or 2,
                    "people": parsed.get("people_count") or 2,
                    "budget_tier": parsed.get("budget_tier") or "standard",
                    "max_total_budget_vnd": parsed.get("max_total_budget_vnd"),
                    "has_elderly": bool(parsed.get("has_elderly")),
                    "has_children": bool(parsed.get("has_children")),
                    "pace": parsed.get("pace") or "MODERATE",
                    "interests": parsed.get("interests") or [],
                    "must_avoid": parsed.get("must_avoid") or [],
                    "custom_notes": prompt,
                }
                st_plan, plan = handle_plan_request(plan_req)
                self.assertEqual(st_plan, 200, f"Plan failed for scenario {scenario_count}: {plan}")

                # Frontend API Contract verification
                for key in (
                    "destination_province",
                    "total_days",
                    "people_count",
                    "estimated_total_cost_vnd",
                    "days",
                    "warnings",
                    "breakdown",
                ):
                    self.assertIn(key, plan, f"Missing {key} for scenario {scenario_count}: {prompt}")

                self.assertEqual(len(plan["days"]), plan_req["days"])
                self.assertGreaterEqual(plan["estimated_total_cost_vnd"], 0)

                # Hard constraint check: must_avoid not violated in returned activities
                if kind == "avoid_temple":
                    for d in plan["days"]:
                        for a in d["activities"]:
                            self.assertNotIn("chùa", a["destination_name"].lower())

                passed_scenarios += 1

        self.assertEqual(scenario_count, 100)
        self.assertEqual(passed_scenarios, 100)

    def test_phase5_main_and_standalone_servers_and_replan(self):
        # Verify both FastAPI app (main.py) and standalone_server expose the core endpoints cleanly
        if main_app is not None:
            route_paths = {getattr(r, "path", "") for r in main_app.app.routes}
            self.assertIn("/api/v1/plan", route_paths)
            self.assertIn("/api/v1/parse-intent", route_paths)
            self.assertIn("/api/v1/replan", route_paths)
        else:
            main_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "main.py"))
            with open(main_path, "r", encoding="utf-8") as f:
                src = f.read()
            self.assertIn('"/api/v1/plan"', src)
            self.assertIn('"/api/v1/parse-intent"', src)
            self.assertIn('"/api/v1/replan"', src)
            self.assertIn("handle_plan_request", src)
        self.assertTrue(hasattr(standalone_server, "VistaAiRequestHandler"))

        st_p, plan = handle_plan_request({"destination": "Đà Nẵng", "days": 2, "people": 2})
        self.assertEqual(st_p, 200)
        st_r, replanned = handle_replan_request({
            "plan": plan,
            "instruction": "Ngày 1 thêm quán cà phê",
            "constraints": {"target_day": 1},
        })
        self.assertEqual(st_r, 200)
        self.assertIn("days", replanned)
        self.assertEqual(len(replanned["days"]), 2)


if __name__ == "__main__":
    unittest.main()
