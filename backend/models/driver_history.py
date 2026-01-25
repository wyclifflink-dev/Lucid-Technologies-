from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, timezone
import uuid


ChangeType = Literal["driver_assigned", "driver_changed", "co_driver_assigned", "co_driver_changed", "co_driver_removed"]


class DriverAssignmentBase(BaseModel):
    vehicle_id: str
    vehicle_number: str
    change_type: ChangeType
    previous_driver: Optional[str] = None
    previous_driver_phone: Optional[str] = None
    new_driver: Optional[str] = None
    new_driver_phone: Optional[str] = None
    changed_by: str  # Admin user ID who made the change
    changed_by_name: str  # Admin name
    notes: Optional[str] = None


class DriverAssignmentCreate(DriverAssignmentBase):
    pass


class DriverAssignmentInDB(DriverAssignmentBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DriverAssignmentResponse(DriverAssignmentBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    created_at: datetime
