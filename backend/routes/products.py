from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
from models.product import ProductCreate, ProductUpdate, ProductInDB, ProductResponse
from models.user import TokenData
from utils.dependencies import get_current_user, require_business

router = APIRouter(prefix="/products", tags=["Products"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


@router.get("", response_model=List[ProductResponse])
async def get_products(
    category: Optional[str] = None,
    industry: Optional[str] = None,
    business_id: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """Get all products with optional filtering."""
    query = {"is_active": True}
    
    if category:
        query["category"] = category
    if industry:
        query["industry"] = industry
    if business_id:
        query["business_id"] = business_id
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    cursor = db.products.find(query, {"_id": 0}).skip(skip).limit(limit)
    products = await cursor.to_list(length=limit)
    
    # Convert datetime strings back to datetime objects
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return products


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    """Get a single product by ID."""
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    if isinstance(product.get('created_at'), str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    
    return product


@router.post("", response_model=ProductResponse)
async def create_product(
    product_data: ProductCreate,
    current_user: TokenData = Depends(require_business)
):
    """Create a new product (business users only)."""
    # Get business info
    business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
    
    if not business:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must have a registered business to create products"
        )
    
    if business.get('status') != 'approved':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your business must be approved to create products"
        )
    
    product_in_db = ProductInDB(
        **product_data.model_dump(),
        business_id=business['id'],
        business_name=business['name']
    )
    
    # Convert to dict for MongoDB
    product_dict = product_in_db.model_dump()
    product_dict['created_at'] = product_dict['created_at'].isoformat()
    product_dict['updated_at'] = product_dict['updated_at'].isoformat()
    
    await db.products.insert_one(product_dict)
    
    return ProductResponse(**product_in_db.model_dump())


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: str,
    product_data: ProductUpdate,
    current_user: TokenData = Depends(require_business)
):
    """Update a product (owner or admin only)."""
    # Get existing product
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check ownership (unless admin)
    if current_user.role != "admin":
        business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
        if not business or business['id'] != product['business_id']:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update your own products"
            )
    
    # Update product
    update_dict = {k: v for k, v in product_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.products.update_one({"id": product_id}, {"$set": update_dict})
    
    # Get updated product
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    
    if isinstance(updated_product.get('created_at'), str):
        updated_product['created_at'] = datetime.fromisoformat(updated_product['created_at'])
    
    return updated_product


@router.delete("/{product_id}")
async def delete_product(
    product_id: str,
    current_user: TokenData = Depends(require_business)
):
    """Delete a product (soft delete - sets is_active to False)."""
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check ownership (unless admin)
    if current_user.role != "admin":
        business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
        if not business or business['id'] != product['business_id']:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own products"
            )
    
    # Soft delete
    await db.products.update_one(
        {"id": product_id}, 
        {"$set": {"is_active": False, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"message": "Product deleted successfully"}


@router.get("/categories/list", response_model=List[str])
async def get_categories():
    """Get all unique product categories."""
    categories = await db.products.distinct("category", {"is_active": True})
    return categories


@router.get("/industries/list", response_model=List[str])
async def get_industries():
    """Get all unique product industries."""
    industries = await db.products.distinct("industry", {"is_active": True})
    return industries
