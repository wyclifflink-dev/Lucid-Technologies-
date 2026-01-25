from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from models.user import TokenData, UserResponse
from utils.auth import decode_access_token

security = HTTPBearer()


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> TokenData:
    """Extract and validate the current user from the JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token = credentials.credentials
    payload = decode_access_token(token)
    
    if payload is None:
        raise credentials_exception
    
    user_id: str = payload.get("sub")
    email: str = payload.get("email")
    role: str = payload.get("role")
    
    if user_id is None:
        raise credentials_exception
    
    return TokenData(user_id=user_id, email=email, role=role)


async def get_current_active_user(current_user: TokenData = Depends(get_current_user)) -> TokenData:
    """Get the current active user."""
    return current_user


async def require_admin(current_user: TokenData = Depends(get_current_user)) -> TokenData:
    """Require admin role for the endpoint."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return current_user


async def require_business(current_user: TokenData = Depends(get_current_user)) -> TokenData:
    """Require business role for the endpoint."""
    if current_user.role not in ["business", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Business access required"
        )
    return current_user


async def require_customer(current_user: TokenData = Depends(get_current_user)) -> TokenData:
    """Require customer role for the endpoint."""
    if current_user.role not in ["customer", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer access required"
        )
    return current_user
