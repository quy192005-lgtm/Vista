from dataclasses import dataclass, field, asdict
from typing import Any, Dict, List, Optional


@dataclass
class HardConstraintsSchema:
    destination: Optional[str] = None
    sub_destination: Optional[str] = None
    origin_province: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    days: Optional[int] = None
    people: Optional[int] = None
    max_total_budget_vnd: Optional[int] = None
    budget_per_person_vnd: Optional[int] = None
    intercity_transport_mode: Optional[str] = None
    transport_mode: Optional[str] = None
    has_elderly: bool = False
    has_children: bool = False
    must_visit: List[str] = field(default_factory=list)


@dataclass
class SoftPreferencesSchema:
    interests: List[str] = field(default_factory=list)
    priority_interests: List[str] = field(default_factory=list)
    budget_tier: Optional[str] = None
    pace: Optional[str] = None
    travel_with: Optional[str] = None
    desired_experiences: List[str] = field(default_factory=list)


@dataclass
class NegativeConstraintsSchema:
    must_avoid: List[str] = field(default_factory=list)
    avoid_keywords: List[str] = field(default_factory=list)


@dataclass
class StructuredIntent:
    hard_constraints: HardConstraintsSchema = field(default_factory=HardConstraintsSchema)
    soft_preferences: SoftPreferencesSchema = field(default_factory=SoftPreferencesSchema)
    negative_constraints: NegativeConstraintsSchema = field(default_factory=NegativeConstraintsSchema)
    unknown_fields: List[str] = field(default_factory=list)
    validation_errors: List[str] = field(default_factory=list)
    confidence: float = 1.0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
