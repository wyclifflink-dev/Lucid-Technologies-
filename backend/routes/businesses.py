from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
from models.business import BusinessCreate, BusinessUpdate, BusinessInDB, BusinessResponse
from models.user import TokenData
from utils.dependencies import get_current_user, require_admin, require_business

router = APIRouter(prefix="/businesses", tags=["Businesses"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


@router.get("", response_model=List[BusinessResponse])
async def get_businesses(
    status: Optional[str] = None,
    industry: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """Get all businesses (public for approved, full list for admin)."""
    query = {}
    
    if status:
        query["status"] = status
    else:
        # By default, only show approved businesses to public
        query["status"] = "approved"
    
    if industry:
        query["industry"] = industry
    
    cursor = db.businesses.find(query, {"_id": 0}).skip(skip).limit(limit)
    businesses = await cursor.to_list(length=limit)
    
    # Convert datetime strings back to datetime objects
    for business in businesses:
        if isinstance(business.get('created_at'), str):
            business['created_at'] = datetime.fromisoformat(business['created_at'])
    
    return businesses


@router.get("/admin/all", response_model=List[BusinessResponse])
async def get_all_businesses(
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get all businesses including pending (admin only)."""
    query = {}
    
    if status:
        query["status"] = status
    
    cursor = db.businesses.find(query, {"_id": 0}).skip(skip).limit(limit)
    businesses = await cursor.to_list(length=limit)
    
    for business in businesses:
        if isinstance(business.get('created_at'), str):
            business['created_at'] = datetime.fromisoformat(business['created_at'])
    
    return businesses


@router.get("/my", response_model=BusinessResponse)
async def get_my_business(current_user: TokenData = Depends(require_business)):
    """Get the current user's business."""
    business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
    
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    if isinstance(business.get('created_at'), str):
        business['created_at'] = datetime.fromisoformat(business['created_at'])
    
    return business


@router.get("/{business_id}", response_model=BusinessResponse)
async def get_business(business_id: str):
    """Get a single business by ID."""
    business = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    if isinstance(business.get('created_at'), str):
        business['created_at'] = datetime.fromisoformat(business['created_at'])
    
    return business


@router.post("", response_model=BusinessResponse)
async def create_business(
    business_data: BusinessCreate,
    current_user: TokenData = Depends(get_current_user)
):
    """Register a new business."""
    # Check if user already has a business
    existing_business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
    if existing_business:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have a registered business"
        )
    
    # Check email uniqueness
    existing_email = await db.businesses.find_one({"email": business_data.email}, {"_id": 0})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Business email already registered"
        )
    
    business_in_db = BusinessInDB(
        **business_data.model_dump(),
        owner_id=current_user.user_id
    )
    
    # Convert to dict for MongoDB
    business_dict = business_in_db.model_dump()
    business_dict['created_at'] = business_dict['created_at'].isoformat()
    business_dict['updated_at'] = business_dict['updated_at'].isoformat()
    
    await db.businesses.insert_one(business_dict)
    
    # Update user's role to business and link business
    await db.users.update_one(
        {"id": current_user.user_id},
        {"$set": {"role": "business", "business_id": business_in_db.id}}
    )
    
    return BusinessResponse(**business_in_db.model_dump())


@router.put("/{business_id}", response_model=BusinessResponse)
async def update_business(
    business_id: str,
    business_data: BusinessUpdate,
    current_user: TokenData = Depends(get_current_user)
):
    """Update a business (owner or admin only)."""
    business = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    # Check ownership (unless admin)
    if current_user.role != "admin" and business['owner_id'] != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own business"
        )
    
    # Only admin can change status
    if business_data.status and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can change business status"
        )
    
    # Update business
    update_dict = {k: v for k, v in business_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.businesses.update_one({"id": business_id}, {"$set": update_dict})
    
    # Get updated business
    updated_business = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    
    if isinstance(updated_business.get('created_at'), str):
        updated_business['created_at'] = datetime.fromisoformat(updated_business['created_at'])
    
    return updated_business


@router.post("/{business_id}/approve")
async def approve_business(
    business_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Approve a business (admin only)."""
    result = await db.businesses.update_one(
        {"id": business_id},
        {"$set": {"status": "approved", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    return {"message": "Business approved successfully"}


@router.post("/{business_id}/suspend")
async def suspend_business(
    business_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Suspend a business (admin only)."""
    result = await db.businesses.update_one(
        {"id": business_id},
        {"$set": {"status": "suspended", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    return {"message": "Business suspended successfully"}
