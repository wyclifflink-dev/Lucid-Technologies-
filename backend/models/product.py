from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid


class ProductBase(BaseModel):
    name: str
    description: str
    price: float = Field(gt=0)
    category: str
    industry: str
    stock: int = Field(ge=0, default=0)
    images: List[str] = Field(default_factory=list)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    category: Optional[str] = None
    industry: Optional[str] = None
    stock: Optional[int] = Field(default=None, ge=0)
    images: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ProductInDB(ProductBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    business_id: str
    business_name: str
    is_active: bool = True
    rating: float = 0.0
    reviews_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ProductResponse(ProductBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    business_id: str
    business_name: str
    is_active: bool
    rating: float
    reviews_count: int
    created_at: datetime
