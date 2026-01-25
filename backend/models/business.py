from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, Literal, List
from datetime import datetime, timezone
import uuid


class BusinessBase(BaseModel):
    name: str
    email: EmailStr
    industry: str
    shipping_model: Literal["direct", "warehousing", "both"] = "direct"
    location: str
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class BusinessCreate(BusinessBase):
    pass


class BusinessUpdate(BaseModel):
    name: Optional[str] = None
    industry: Optional[str] = None
    shipping_model: Optional[Literal["direct", "warehousing", "both"]] = None
    location: Optional[str] = None
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    status: Optional[Literal["pending", "approved", "suspended"]] = None


class BusinessInDB(BusinessBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    owner_id: str  # User ID of the business owner
    status: Literal["pending", "approved", "suspended"] = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    # Warehouse assignments
    warehouse_ids: List[str] = Field(default_factory=list)


class BusinessResponse(BusinessBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    owner_id: str
    status: str
    created_at: datetime
    warehouse_ids: List[str] = []
