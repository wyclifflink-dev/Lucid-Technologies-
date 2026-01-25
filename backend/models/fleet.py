from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, timezone
import uuid


VehicleStatus = Literal["available", "in-transit", "maintenance", "out-of-service"]
VehicleType = Literal["Motorcycle", "Van", "Truck", "Mini-Truck"]


class VehicleBase(BaseModel):
    vehicle_number: str
    type: VehicleType
    driver: str
    driver_phone: Optional[str] = None
    co_driver: Optional[str] = None  # Co-driver/Conductor name
    co_driver_phone: Optional[str] = None
    capacity: str  # e.g., "1000kg", "50kg"
    location: str


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    vehicle_number: Optional[str] = None
    type: Optional[VehicleType] = None
    driver: Optional[str] = None
    driver_phone: Optional[str] = None
    co_driver: Optional[str] = None
    co_driver_phone: Optional[str] = None
    capacity: Optional[str] = None
    location: Optional[str] = None
    status: Optional[VehicleStatus] = None
    current_order: Optional[str] = None


class VehicleInDB(VehicleBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: VehicleStatus = "available"
    current_order: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class VehicleResponse(VehicleBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    status: str
    current_order: Optional[str] = None
    created_at: datetime
