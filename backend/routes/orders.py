from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
import uuid
from models.order import (
    OrderCreate, OrderUpdate, OrderInDB, OrderResponse, 
    OrderItem, InsuranceDetails, ORDER_STATUS_VALUES
)
from models.user import TokenData
from utils.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/orders", tags=["Orders"])

# Database reference will be set from server.py
db = None

# Shipping fee configuration
SHIPPING_FEES = {
    "same-day": 1500,
    "overnight": 800,
    "2-days": 500,
    "5-days": 300
}

def set_database(database):
    global db
    db = database


def calculate_shipping_fee(priority: str, subtotal: float) -> float:
    """Calculate shipping fee based on priority and order value."""
    base_fee = SHIPPING_FEES.get(priority, 500)
    # Free shipping for orders over 50,000 KSh
    if subtotal >= 50000:
        return 0
    return base_fee


def generate_tracking_number() -> str:
    """Generate a unique tracking number."""
    return f"EPH-TRK-{uuid.uuid4().hex[:8].upper()}"


@router.get("", response_model=List[OrderResponse])
async def get_orders(
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(get_current_user)
):
    """Get orders based on user role."""
    query = {}
    
    # Filter by role
    if current_user.role == "customer":
        query["customer_id"] = current_user.user_id
    elif current_user.role == "business":
        # Business can see orders containing their products
        business = await db.businesses.find_one({"owner_id": current_user.user_id}, {"_id": 0})
        if business:
            # For now, show all orders (in real app, filter by business products)
            pass
    # Admin can see all orders
    
    if status:
        query["status"] = status
    
    cursor = db.orders.find(query, {"_id": 0}).skip(skip).limit(limit).sort("created_at", -1)
    orders = await cursor.to_list(length=limit)
    
    # Convert datetime strings back to datetime objects
    for order in orders:
        if isinstance(order.get('created_at'), str):
            order['created_at'] = datetime.fromisoformat(order['created_at'])
    
    return orders


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: str,
    current_user: TokenData = Depends(get_current_user)
):
    """Get a single order by ID."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Check access rights
    if current_user.role == "customer" and order['customer_id'] != current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own orders"
        )
    
    if isinstance(order.get('created_at'), str):
        order['created_at'] = datetime.fromisoformat(order['created_at'])
    
    return order


@router.post("", response_model=OrderResponse)
async def create_order(
    order_data: OrderCreate,
    current_user: TokenData = Depends(get_current_user)
):
    """Create a new order (customer only)."""
    # Get customer info
    user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Calculate totals
    subtotal = sum(item.price * item.quantity for item in order_data.items)
    shipping_fee = calculate_shipping_fee(order_data.shipping_priority, subtotal)
    
    # Calculate insurance if provided
    insurance = order_data.insurance
    insurance_premium = 0
    if insurance and insurance.is_insured and insurance.declared_value:
        rate = 0.03 if insurance.insurance_type == "perishable" else 0.015
        insurance_premium = insurance.declared_value * rate
        insurance.premium = insurance_premium
        insurance.compensation_value = insurance.declared_value * 0.9  # 90% compensation
    
    total = subtotal + shipping_fee + insurance_premium
    
    order_in_db = OrderInDB(
        items=order_data.items,
        shipping_address=order_data.shipping_address,
        shipping_priority=order_data.shipping_priority,
        payment_method=order_data.payment_method,
        customer_id=current_user.user_id,
        customer_name=user['name'],
        customer_email=user['email'],
        subtotal=subtotal,
        shipping_fee=shipping_fee,
        total=total,
        tracking_number=generate_tracking_number(),
        insurance=insurance
    )
    
    # Convert to dict for MongoDB
    order_dict = order_in_db.model_dump()
    order_dict['created_at'] = order_dict['created_at'].isoformat()
    order_dict['updated_at'] = order_dict['updated_at'].isoformat()
    
    await db.orders.insert_one(order_dict)
    
    # Update product stock
    for item in order_data.items:
        await db.products.update_one(
            {"id": item.product_id},
            {"$inc": {"stock": -item.quantity}}
        )
    
    return OrderResponse(**order_in_db.model_dump())


@router.put("/{order_id}", response_model=OrderResponse)
async def update_order(
    order_id: str,
    order_data: OrderUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """Update order status or assign vehicle (admin only)."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Validate status if provided
    if order_data.status and order_data.status not in ORDER_STATUS_VALUES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status. Must be one of: {ORDER_STATUS_VALUES}"
        )
    
    # Handle vehicle assignment
    if order_data.assigned_vehicle:
        # Free up old vehicle if assigned
        if order.get('assigned_vehicle'):
            await db.fleet.update_one(
                {"id": order['assigned_vehicle']},
                {"$set": {"status": "available", "current_order": None}}
            )
        
        # Assign new vehicle (if not "unassigned")
        if order_data.assigned_vehicle != "unassigned":
            vehicle = await db.fleet.find_one({"id": order_data.assigned_vehicle}, {"_id": 0})
            if not vehicle:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Vehicle not found"
                )
            
            await db.fleet.update_one(
                {"id": order_data.assigned_vehicle},
                {"$set": {"status": "in-transit", "current_order": order_id}}
            )
        else:
            # Unassigning vehicle
            order_data.assigned_vehicle = None
    
    # Update order
    update_dict = {k: v for k, v in order_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.orders.update_one({"id": order_id}, {"$set": update_dict})
    
    # Get updated order
    updated_order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if isinstance(updated_order.get('created_at'), str):
        updated_order['created_at'] = datetime.fromisoformat(updated_order['created_at'])
    
    return updated_order


@router.post("/{order_id}/cancel")
async def cancel_order(
    order_id: str,
    current_user: TokenData = Depends(get_current_user)
):
    """Cancel an order (customer can cancel pending orders, admin can cancel any)."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Check permissions
    if current_user.role == "customer":
        if order['customer_id'] != current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only cancel your own orders"
            )
        if order['status'] != 'pending':
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Can only cancel pending orders"
            )
    
    # Free up assigned vehicle
    if order.get('assigned_vehicle'):
        await db.fleet.update_one(
            {"id": order['assigned_vehicle']},
            {"$set": {"status": "available", "current_order": None}}
        )
    
    # Update order status
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": "cancelled",
            "assigned_vehicle": None,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Restore product stock
    for item in order['items']:
        await db.products.update_one(
            {"id": item['product_id']},
            {"$inc": {"stock": item['quantity']}}
        )
    
    return {"message": "Order cancelled successfully"}


@router.get("/track/{tracking_number}")
async def track_order(tracking_number: str):
    """Track an order by tracking number (public endpoint)."""
    order = await db.orders.find_one({"tracking_number": tracking_number}, {"_id": 0})
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Return limited tracking info
    return {
        "tracking_number": order['tracking_number'],
        "status": order['status'],
        "shipping_address": order['shipping_address'],
        "created_at": order['created_at']
    }
