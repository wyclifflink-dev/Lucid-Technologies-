from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, Literal
from datetime import datetime, timezone
import uuid


class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: Literal["customer", "business", "admin"] = "customer"


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Literal["customer", "business", "admin"] = "customer"


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: Literal["customer", "business", "admin"] = "customer"


class UserInDB(UserBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    hashed_password: str
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    # For business users
    business_id: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    is_active: bool
    created_at: datetime
    business_id: Optional[str] = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
