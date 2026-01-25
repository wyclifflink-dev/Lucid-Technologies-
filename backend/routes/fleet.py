from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
import uuid
from models.fleet import VehicleCreate, VehicleUpdate, VehicleInDB, VehicleResponse
from models.user import TokenData
from utils.dependencies import require_admin

router = APIRouter(prefix="/fleet", tags=["Fleet Management"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


@router.get("", response_model=List[VehicleResponse])
async def get_vehicles(
    status: Optional[str] = None,
    type: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get all fleet vehicles (admin only)."""
    query = {}
    
    if status:
        query["status"] = status
    if type:
        query["type"] = type
    
    cursor = db.fleet.find(query, {"_id": 0}).skip(skip).limit(limit)
    vehicles = await cursor.to_list(length=limit)
    
    for vehicle in vehicles:
        if isinstance(vehicle.get('created_at'), str):
            vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    
    return vehicles


@router.get("/available", response_model=List[VehicleResponse])
async def get_available_vehicles(current_user: TokenData = Depends(require_admin)):
    """Get all available vehicles for assignment."""
    cursor = db.fleet.find({"status": "available"}, {"_id": 0})
    vehicles = await cursor.to_list(length=100)
    
    for vehicle in vehicles:
        if isinstance(vehicle.get('created_at'), str):
            vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    
    return vehicles


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get a single vehicle by ID."""
    vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found"
        )
    
    if isinstance(vehicle.get('created_at'), str):
        vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    
    return vehicle


@router.post("", response_model=VehicleResponse)
async def create_vehicle(
    vehicle_data: VehicleCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Add a new vehicle to the fleet (admin only)."""
    # Check for duplicate vehicle number
    existing = await db.fleet.find_one({"vehicle_number": vehicle_data.vehicle_number}, {"_id": 0})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vehicle number already exists"
        )
    
    vehicle_in_db = VehicleInDB(**vehicle_data.model_dump())
    
    # Convert to dict for MongoDB
    vehicle_dict = vehicle_in_db.model_dump()
    vehicle_dict['created_at'] = vehicle_dict['created_at'].isoformat()
    vehicle_dict['updated_at'] = vehicle_dict['updated_at'].isoformat()
    
    await db.fleet.insert_one(vehicle_dict)
    
    return VehicleResponse(**vehicle_in_db.model_dump())


@router.put("/{vehicle_id}", response_model=VehicleResponse)
async def update_vehicle(
    vehicle_id: str,
    vehicle_data: VehicleUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """Update a vehicle (admin only)."""
    vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found"
        )
    
    # Check for duplicate vehicle number if being updated
    if vehicle_data.vehicle_number and vehicle_data.vehicle_number != vehicle['vehicle_number']:
        existing = await db.fleet.find_one({"vehicle_number": vehicle_data.vehicle_number}, {"_id": 0})
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Vehicle number already exists"
            )
    
    # Get admin user info for history logging
    admin_user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    admin_name = admin_user.get('name', 'Unknown Admin') if admin_user else 'Unknown Admin'
    
    # Track driver changes for history
    history_records = []
    now = datetime.now(timezone.utc).isoformat()
    
    # Check if driver changed
    if vehicle_data.driver is not None and vehicle_data.driver != vehicle.get('driver'):
        change_type = "driver_assigned" if not vehicle.get('driver') else "driver_changed"
        history_records.append({
            "id": str(uuid.uuid4()),
            "vehicle_id": vehicle_id,
            "vehicle_number": vehicle.get('vehicle_number'),
            "change_type": change_type,
            "previous_driver": vehicle.get('driver'),
            "previous_driver_phone": vehicle.get('driver_phone'),
            "new_driver": vehicle_data.driver,
            "new_driver_phone": vehicle_data.driver_phone,
            "changed_by": current_user.user_id,
            "changed_by_name": admin_name,
            "notes": None,
            "created_at": now
        })
    
    # Check if co-driver changed
    old_co_driver = vehicle.get('co_driver')
    new_co_driver = vehicle_data.co_driver
    
    if new_co_driver != old_co_driver:
        if not old_co_driver and new_co_driver:
            change_type = "co_driver_assigned"
        elif old_co_driver and not new_co_driver:
            change_type = "co_driver_removed"
        else:
            change_type = "co_driver_changed"
        
        history_records.append({
            "id": str(uuid.uuid4()),
            "vehicle_id": vehicle_id,
            "vehicle_number": vehicle.get('vehicle_number'),
            "change_type": change_type,
            "previous_driver": old_co_driver,
            "previous_driver_phone": vehicle.get('co_driver_phone'),
            "new_driver": new_co_driver,
            "new_driver_phone": vehicle_data.co_driver_phone,
            "changed_by": current_user.user_id,
            "changed_by_name": admin_name,
            "notes": None,
            "created_at": now
        })
    
    # Insert history records
    if history_records:
        await db.driver_history.insert_many(history_records)
    
    # Update vehicle
    update_dict = {k: v for k, v in vehicle_data.model_dump().items() if v is not None}
    update_dict['updated_at'] = now
    
    await db.fleet.update_one({"id": vehicle_id}, {"$set": update_dict})
    
    # Get updated vehicle
    updated_vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    
    if isinstance(updated_vehicle.get('created_at'), str):
        updated_vehicle['created_at'] = datetime.fromisoformat(updated_vehicle['created_at'])
    
    return updated_vehicle


@router.delete("/{vehicle_id}")
async def delete_vehicle(
    vehicle_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Delete a vehicle from the fleet (admin only)."""
    vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found"
        )
    
    if vehicle.get('current_order'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete vehicle with active order assignment"
        )
    
    await db.fleet.delete_one({"id": vehicle_id})
    
    return {"message": "Vehicle deleted successfully"}


@router.post("/{vehicle_id}/assign/{order_id}")
async def assign_vehicle_to_order(
    vehicle_id: str,
    order_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Assign a vehicle to an order (admin only)."""
    vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found"
        )
    
    if vehicle['status'] != 'available':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vehicle is not available"
        )
    
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Update vehicle
    await db.fleet.update_one(
        {"id": vehicle_id},
        {"$set": {
            "status": "in-transit",
            "current_order": order_id,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Update order
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "assigned_vehicle": vehicle_id,
            "status": "in-transit-shipper",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": f"Vehicle {vehicle['vehicle_number']} assigned to order {order_id}"}


@router.post("/{vehicle_id}/release")
async def release_vehicle(
    vehicle_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Release a vehicle from its current assignment (admin only)."""
    vehicle = await db.fleet.find_one({"id": vehicle_id}, {"_id": 0})
    
    if not vehicle:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found"
        )
    
    # Clear order assignment if exists
    if vehicle.get('current_order'):
        await db.orders.update_one(
            {"id": vehicle['current_order']},
            {"$set": {
                "assigned_vehicle": None,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    # Update vehicle
    await db.fleet.update_one(
        {"id": vehicle_id},
        {"$set": {
            "status": "available",
            "current_order": None,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Vehicle released successfully"}
