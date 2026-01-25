from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, timezone
import uuid


# Location types
LocationType = Literal["sorting_centre", "warehouse", "distribution_centre"]
ItemStatus = Literal["in_storage", "reserved", "picked", "shipped", "returned"]
MovementType = Literal["inbound", "outbound"]
MovementStatus = Literal["pending", "processing", "completed", "cancelled"]


class StorageLocation(BaseModel):
    """Represents a specific storage location (aisle-rack-bin)"""
    aisle: str  # e.g., "A", "B", "C"
    rack: str   # e.g., "01", "02", "03"
    bin: str    # e.g., "001", "002", "003"
    level: Optional[str] = None  # e.g., "1", "2", "3" for multi-level racks
    
    @property
    def location_code(self) -> str:
        """Generate location code like A-01-001-L1"""
        code = f"{self.aisle}-{self.rack}-{self.bin}"
        if self.level:
            code += f"-L{self.level}"
        return code


class StorageLocationFull(StorageLocation):
    """Storage location with capacity info"""
    capacity: int = 10  # Max items
    current_count: int = 0
    is_available: bool = True


# ==================== WAREHOUSE ITEM ====================

class WarehouseItemBase(BaseModel):
    item_number: str  # Unique item/parcel number
    product_id: Optional[str] = None
    product_name: str
    quantity: int = 1
    order_id: Optional[str] = None  # Associated order if any
    business_id: Optional[str] = None
    business_name: Optional[str] = None


class WarehouseItemCreate(WarehouseItemBase):
    warehouse_id: str
    aisle: str
    rack: str
    bin: str
    level: Optional[str] = None


class WarehouseItemUpdate(BaseModel):
    aisle: Optional[str] = None
    rack: Optional[str] = None
    bin: Optional[str] = None
    level: Optional[str] = None
    status: Optional[ItemStatus] = None
    quantity: Optional[int] = None


class WarehouseItemInDB(WarehouseItemBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    warehouse_id: str
    warehouse_name: str
    # Location
    aisle: str
    rack: str
    bin: str
    level: Optional[str] = None
    location_code: str  # Computed: A-01-001-L1
    # Status
    status: ItemStatus = "in_storage"
    # Timestamps
    received_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WarehouseItemResponse(WarehouseItemBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    warehouse_id: str
    warehouse_name: str
    aisle: str
    rack: str
    bin: str
    level: Optional[str] = None
    location_code: str
    status: str
    received_at: datetime


# ==================== INBOUND/OUTBOUND MOVEMENTS ====================

class MovementItemBase(BaseModel):
    item_number: str
    product_name: str
    quantity: int = 1
    aisle: Optional[str] = None
    rack: Optional[str] = None
    bin: Optional[str] = None
    level: Optional[str] = None


class InboundMovementCreate(BaseModel):
    warehouse_id: str
    source: str  # Where items are coming from
    reference_number: Optional[str] = None  # PO number, transfer number, etc.
    items: List[MovementItemBase]
    notes: Optional[str] = None


class OutboundMovementCreate(BaseModel):
    warehouse_id: str
    destination: str  # Where items are going
    order_id: Optional[str] = None
    reference_number: Optional[str] = None
    items: List[MovementItemBase]
    shipping_priority: Optional[str] = None
    notes: Optional[str] = None


class MovementInDB(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    movement_type: MovementType
    warehouse_id: str
    warehouse_name: str
    # Source/Destination
    source: Optional[str] = None  # For inbound
    destination: Optional[str] = None  # For outbound
    order_id: Optional[str] = None
    reference_number: Optional[str] = None
    # Items
    items: List[MovementItemBase]
    total_items: int = 0
    # Status
    status: MovementStatus = "pending"
    # Tracking
    created_by: str
    created_by_name: str
    processed_by: Optional[str] = None
    processed_by_name: Optional[str] = None
    # Timestamps
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    processed_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None


class MovementResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    movement_type: str
    warehouse_id: str
    warehouse_name: str
    source: Optional[str] = None
    destination: Optional[str] = None
    order_id: Optional[str] = None
    reference_number: Optional[str] = None
    items: List[MovementItemBase]
    total_items: int
    status: str
    created_by_name: str
    processed_by_name: Optional[str] = None
    created_at: datetime
    processed_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None


# ==================== WAREHOUSE LOCATION STRUCTURE ====================

class AisleConfig(BaseModel):
    """Configuration for an aisle"""
    aisle_id: str  # e.g., "A", "B"
    name: str  # e.g., "Aisle A - Electronics"
    rack_count: int = 10
    bins_per_rack: int = 5
    levels_per_rack: int = 3
    total_capacity: int = 0  # Computed
    used_capacity: int = 0


class WarehouseLayoutUpdate(BaseModel):
    """Update warehouse layout configuration"""
    aisles: Optional[List[AisleConfig]] = None
    default_rack_count: Optional[int] = None
    default_bins_per_rack: Optional[int] = None
    default_levels: Optional[int] = None
