import logging
import uuid
from typing import Any, Dict, Optional, Tuple
import config

logger = logging.getLogger("ai_handlers")


def handle_plan_request(
    body: Dict[str, Any], admin_inspect_header: str = ""
) -> Tuple[int, Dict[str, Any]]:
    """Unified handler for POST /api/v1/plan across FastAPI and Standalone servers."""
    from api.contract import (
        parse_plan_request,
        serialize_plan,
        ProvinceNotSupportedError,
        InvalidBudgetTierError,
        InvalidInputError,
        InsufficientDestinationsError,
        PlanVerificationError,
    )
    from engine.planner import VistaMasterPlanner

    req_id = str(uuid.uuid4())
    try:
        hdr_inspect = str(admin_inspect_header or "").strip().lower()
        is_admin = hdr_inspect in ("true", "1", config.ADMIN_INSPECT_TOKEN.lower()) or bool(
            body.get("include_internal_diagnostics")
        )
        effective_body = dict(body)
        session_id = str(body.get("session_id") or "").strip()
        turn_count = None
        if getattr(config, "ENABLE_CONTEXT_MEMORY", True) and session_id:
            from intent.context_manager import context_manager
            merged_ctx = context_manager.merge_turn(session_id=session_id, parsed_intent=effective_body)
            turn_count = merged_ctx.get("turn_count")
            # Preserve merged constraints when omitted in current turn
            for ctx_key in ("has_elderly", "has_children", "must_avoid", "interests", "max_total_budget_vnd", "pace"):
                if ctx_key not in effective_body or effective_body.get(ctx_key) in (None, [], False):
                    if merged_ctx.get(ctx_key) not in (None, []):
                        effective_body[ctx_key] = merged_ctx[ctx_key]

        constraints = parse_plan_request(effective_body)
        constraints.include_internal_diagnostics = is_admin
        if getattr(constraints, "rejected_destination_ids", None):
            from engine.feedback import feedback_tracker
            for r_id in constraints.rejected_destination_ids:
                feedback_tracker.record_rejection(
                    r_id,
                    province=constraints.destination_province,
                    reason="USER_REJECTED",
                    session_id=session_id or None,
                )
        plan_obj = VistaMasterPlanner.generate_plan(constraints)
        serialized = serialize_plan(
            plan_obj, request_id=req_id, include_internal_diagnostics=is_admin
        )
        if getattr(config, "ENABLE_CONTEXT_MEMORY", True) and session_id:
            from intent.context_manager import context_manager
            try:
                setattr(constraints, "session_id", session_id)
            except Exception:
                pass
            sess = context_manager.get_session(session_id)
            if sess is not None:
                sess["active_plan"] = serialized
            serialized["session_id"] = session_id
            if turn_count is not None:
                serialized["turn_count"] = turn_count
        return 200, serialized
    except ProvinceNotSupportedError as pe:
        return 422, {"code": "PROVINCE_NOT_SUPPORTED", "message": str(pe), "request_id": req_id}
    except InvalidBudgetTierError as be:
        return 422, {"code": "INVALID_BUDGET_TIER", "message": str(be), "request_id": req_id}
    except InvalidInputError as ie:
        return 422, {
            "code": "INVALID_INPUT",
            "message": str(ie),
            "field": ie.field,
            "request_id": req_id,
        }
    except InsufficientDestinationsError as ide:
        return 422, {"code": "INSUFFICIENT_DESTINATIONS", "message": str(ide), "request_id": req_id}
    except PlanVerificationError as ve:
        return 500, {
            "code": "PLAN_VERIFICATION_FAILED",
            "message": str(ve),
            "errors": ve.errors,
            "request_id": req_id,
        }
    except Exception as e:
        logger.exception("Unhandled error in handle_plan_request (request_id=%s): %s", req_id, e)
        return 500, {
            "code": "INTERNAL_SERVER_ERROR",
            "message": "Đã xảy ra lỗi nội bộ máy chủ, vui lòng thử lại sau.",
            "request_id": req_id,
        }


def handle_replan_request(body: Dict[str, Any]) -> Tuple[int, Dict[str, Any]]:
    """Unified handler for POST /api/v1/replan."""
    from engine.replanner import VistaReplannerEngine

    plan_data = body.get("plan") or {}
    instruction = str(body.get("instruction") or "")
    constraints = dict(body.get("constraints") or {}) if isinstance(body.get("constraints"), dict) else {}
    session_id = str(body.get("session_id") or "").strip()
    if not plan_data or not instruction.strip():
        return 422, {"code": "INVALID_INPUT", "message": "Thiếu dữ liệu lịch trình hoặc yêu cầu điều chỉnh."}
    try:
        if getattr(config, "ENABLE_CONTEXT_MEMORY", True) and session_id:
            from intent.context_manager import context_manager
            try:
                setattr(constraints, "session_id", session_id)
            except Exception:
                pass
            sess = context_manager.get_session(session_id)
            if sess and isinstance(sess.get("state"), dict):
                st = sess["state"]
                for k in ("has_elderly", "has_children", "must_avoid", "interests", "max_total_budget_vnd"):
                    if k not in constraints and st.get(k) not in (None, []):
                        constraints[k] = st[k]
        updated = VistaReplannerEngine.replan_itinerary(plan_data, instruction, constraints)
        if getattr(config, "ENABLE_CONTEXT_MEMORY", True) and session_id:
            from intent.context_manager import context_manager
            try:
                setattr(constraints, "session_id", session_id)
            except Exception:
                pass
            sess = context_manager.get_session(session_id)
            if sess is not None:
                sess["active_plan"] = updated
            updated["session_id"] = session_id
        return 200, updated
    except Exception as e:
        logger.exception("Unhandled error in handle_replan_request: %s", e)
        return 500, {"code": "INTERNAL_SERVER_ERROR", "message": str(e)}


def handle_parse_intent_request(body: Dict[str, Any]) -> Tuple[int, Dict[str, Any]]:
    """Unified handler for POST /api/v1/parse-intent (supports optional multi-turn session_id)."""
    from intent.intent_parser import IntentParserEngine

    prompt = str(body.get("prompt") or "")
    session_id = body.get("session_id")
    current_plan = body.get("current_plan")
    parsed = IntentParserEngine.parse_intent(prompt)

    if config.ENABLE_CONTEXT_MEMORY and session_id:
        from intent.context_manager import context_manager
        merged = context_manager.merge_turn(
            session_id=str(session_id),
            parsed_intent=parsed,
            current_plan=current_plan,
        )
        return 200, merged
    return 200, parsed
