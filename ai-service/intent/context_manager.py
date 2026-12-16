import time
from typing import Any, Dict, List, Optional


class ConversationContextManager:
    """Duy trì ngữ cảnh hội thoại nhiều lượt (B2) với Delta Merge và TTL dọn bộ nhớ."""

    def __init__(self, ttl_seconds: int = 3600):
        self._sessions: Dict[str, Dict[str, Any]] = {}
        self._ttl_seconds = ttl_seconds

    def _cleanup_expired(self) -> None:
        now = time.time()
        expired = [
            sid for sid, state in self._sessions.items()
            if now - state.get("updated_at", 0) > self._ttl_seconds
        ]
        for sid in expired:
            self._sessions.pop(sid, None)

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        self._cleanup_expired()
        return self._sessions.get(session_id)

    def merge_turn(
        self,
        session_id: str,
        parsed_intent: Dict[str, Any],
        current_plan: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        self._cleanup_expired()
        prev = self._sessions.get(session_id, {})
        prev_state = dict(prev.get("state") or {})
        prev_plan = current_plan or prev.get("active_plan")

        merged = dict(prev_state)
        scalar_fields = [
            "destination", "sub_destination", "origin_province",
            "start_date", "end_date", "days", "total_days", "people", "people_count",
            "max_total_budget_vnd", "budget_per_person_vnd",
            "budget_tier", "pace", "travel_with",
            "arrival_time", "departure_time",
            "intercity_transport_mode", "transport_mode",
        ]
        for key in scalar_fields:
            val = parsed_intent.get(key)
            if val is not None and val != "":
                merged[key] = val

        for bool_key in ("has_elderly", "has_children"):
            if parsed_intent.get(bool_key) is True:
                merged[bool_key] = True
            elif bool_key not in merged:
                merged[bool_key] = False

        for list_key in ("interests", "priority_interests", "must_avoid", "must_visit"):
            prev_vals: List[str] = list(merged.get(list_key) or [])
            new_vals: List[str] = list(parsed_intent.get(list_key) or [])
            for item in new_vals:
                if item and item not in prev_vals:
                    prev_vals.append(item)
            merged[list_key] = prev_vals

        if parsed_intent.get("custom_notes"):
            old_notes = str(merged.get("custom_notes") or "").strip()
            new_note = str(parsed_intent["custom_notes"]).strip()
            merged["custom_notes"] = f"{old_notes}; {new_note}".strip("; ") if old_notes else new_note

        # Determine action_mode: PARTIAL_REPLAN if an active plan exists for the same destination and user adds/changes a constraint
        same_dest = (
            prev_plan
            and merged.get("destination")
            and str(prev_plan.get("destination_province", "")).lower() == str(merged.get("destination", "")).lower()
        )
        if not merged.get("destination"):
            action_mode = "ASK_CLARIFICATION"
        elif same_dest and (
            parsed_intent.get("must_avoid")
            or parsed_intent.get("must_visit")
            or parsed_intent.get("interests")
            or parsed_intent.get("pace")
        ):
            action_mode = "PARTIAL_REPLAN"
        else:
            action_mode = "CREATE_NEW"

        self._sessions[session_id] = {
            "state": merged,
            "active_plan": prev_plan,
            "turns": int(prev.get("turns", 0)) + 1,
            "updated_at": time.time(),
        }

        result = dict(parsed_intent)
        result.update(merged)
        result["session_id"] = session_id
        result["turn_count"] = self._sessions[session_id]["turns"]
        result["action_mode"] = action_mode
        return result


context_manager = ConversationContextManager()
