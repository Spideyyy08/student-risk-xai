"""
Intervention Management Schemas.
"""

from typing import List, Optional
from pydantic import BaseModel, ConfigDict, field_validator


class InterventionFollowupCreate(BaseModel):
    note: str
    status: Optional[str] = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("note")
    @classmethod
    def validate_note(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Follow-up note cannot be empty.")
        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        valid = ["Planned", "In progress", "Completed"]
        if v not in valid:
            raise ValueError(f"Invalid intervention status. Allowed: {valid}")
        return v


class InterventionFollowupOut(BaseModel):
    id: int
    status: Optional[str] = None
    note: str
    created_by_name: Optional[str] = None
    created_at: str

    model_config = ConfigDict(from_attributes=True)


class InterventionCreate(BaseModel):
    student_id: str
    type: str  # Counselling, Extra class, Parent meeting, Mentor assigned
    status: str = "Planned"  # Planned, In progress, Completed
    date: str  # YYYY-MM-DD
    notes: Optional[str] = None
    semester: Optional[str] = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        valid = ["Counselling", "Extra class", "Parent meeting", "Mentor assigned"]
        if v not in valid:
            raise ValueError(f"Invalid intervention type. Allowed: {valid}")
        return v

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        valid = ["Planned", "In progress", "Completed"]
        if v not in valid:
            raise ValueError(f"Invalid intervention status. Allowed: {valid}")
        return v


class InterventionUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    followup_note: Optional[str] = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        valid = ["Planned", "In progress", "Completed"]
        if v not in valid:
            raise ValueError(f"Invalid intervention status. Allowed: {valid}")
        return v


class InterventionOut(BaseModel):
    id: int
    student_id: str
    student_name: str
    division: str
    semester: str
    type: str
    date: str
    status: str
    notes: Optional[str] = ""
    followups: List[InterventionFollowupOut] = []

    model_config = ConfigDict(from_attributes=True)


class InterventionCreateResponse(BaseModel):
    success: bool = True
    item: InterventionOut

    model_config = ConfigDict(from_attributes=True)