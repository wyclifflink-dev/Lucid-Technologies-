from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict
from datetime import datetime, timezone
import uuid


class StorageZone(BaseModel):
    total: int
    used: int


class WarehouseBase(BaseModel):
    name: str
    location: str
    capacity: str  # e.g., "10000 items"
    # Space utilization metrics
    total_floor_space: int  # in square meters
    used_floor_space: int = 0
    total_rack_space: int  # in pallet positions
    used_rack_space: int = 0
    storage_zones: Dict[str, StorageZone] = Field(default_factory=dict)
    picking_locations: int = 0
    loading_bays: int = 0
    active_loading_bays: int = 0


class WarehouseCreate(WarehouseBase):
    pass


class WarehouseUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    capacity: Optional[str] = None
    current_stock: Optional[int] = None
    total_floor_space: Optional[int] = None
    used_floor_space: Optional[int] = None
    total_rack_space: Optional[int] = None
    used_rack_space: Optional[int] = None
    storage_zones: Optional[Dict[str, StorageZone]] = None
    picking_locations: Optional[int] = None
    loading_bays: Optional[int] = None
    active_loading_bays: Optional[int] = None


class WarehouseInDB(WarehouseBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    current_stock: int = 0
    business_ids: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WarehouseResponse(WarehouseBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    current_stock: int
    business_ids: List[str]
    created_at: datetime
