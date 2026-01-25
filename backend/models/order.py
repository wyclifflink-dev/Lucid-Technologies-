from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, timezone
import uuid


# Order Status values matching the frontend
ORDER_STATUS_VALUES = [
    "pending",
    "confirmed",
    "in-transit-shipper",
    "collected",
    "in-transit-sorting",
    "at-sorting-center",
    "in-transit-delivery",
    "out-for-delivery",
    "delivered",
    "failed-delivery",
    "returned",
    "cancelled"
]

OrderStatus = Literal[
    "pending",
    "confirmed", 
    "in-transit-shipper",
    "collected",
    "in-transit-sorting",
    "at-sorting-center",
    "in-transit-delivery",
    "out-for-delivery",
    "delivered",
    "failed-delivery",
    "returned",
    "cancelled"
]

ShippingPriority = Literal["same-day", "overnight", "2-days", "5-days"]
PaymentMethod = Literal["mpesa", "card", "bank"]


class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int = Field(gt=0)
    price: float = Field(gt=0)


class InsuranceDetails(BaseModel):
    is_insured: bool = False
    insurance_type: Optional[Literal["perishable", "ordinary"]] = None
    declared_value: Optional[float] = None
    premium: Optional[float] = None
    compensation_value: Optional[float] = None


class OrderBase(BaseModel):
    items: List[OrderItem]
    shipping_address: str
    shipping_priority: ShippingPriority
    payment_method: PaymentMethod


class OrderCreate(OrderBase):
    insurance: Optional[InsuranceDetails] = None


class OrderUpdate(BaseModel):
    status: Optional[OrderStatus] = None
    assigned_vehicle: Optional[str] = None
    tracking_number: Optional[str] = None


class OrderInDB(OrderBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    customer_name: str
    customer_email: EmailStr
    subtotal: float
    shipping_fee: float
    total: float
    status: OrderStatus = "pending"
    tracking_number: Optional[str] = None
    assigned_vehicle: Optional[str] = None
    insurance: Optional[InsuranceDetails] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class OrderResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    customer_id: str
    customer_name: str
    customer_email: str
    items: List[OrderItem]
    subtotal: float
    shipping_fee: float
    total: float
    shipping_address: str
    shipping_priority: str
    payment_method: str
    status: str
    tracking_number: Optional[str] = None
    assigned_vehicle: Optional[str] = None
    insurance: Optional[InsuranceDetails] = None
    created_at: datetime
