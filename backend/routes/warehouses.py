from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
from models.warehouse import WarehouseCreate, WarehouseUpdate, WarehouseInDB, WarehouseResponse
from models.user import TokenData
from utils.dependencies import require_admin

router = APIRouter(prefix="/warehouses", tags=["Warehouse Management"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


@router.get("", response_model=List[WarehouseResponse])
async def get_warehouses(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get all warehouses (admin only)."""
    cursor = db.warehouses.find({}, {"_id": 0}).skip(skip).limit(limit)
    warehouses = await cursor.to_list(length=limit)
    
    for warehouse in warehouses:
        if isinstance(warehouse.get('created_at'), str):
            warehouse['created_at'] = datetime.fromisoformat(warehouse['created_at'])
    
    return warehouses


@router.get("/{warehouse_id}", response_model=WarehouseResponse)
async def get_warehouse(
    warehouse_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get a single warehouse by ID."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    if isinstance(warehouse.get('created_at'), str):
        warehouse['created_at'] = datetime.fromisoformat(warehouse['created_at'])
    
    return warehouse


@router.post("", response_model=WarehouseResponse)
async def create_warehouse(
    warehouse_data: WarehouseCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Create a new warehouse (admin only)."""
    warehouse_in_db = WarehouseInDB(**warehouse_data.model_dump())
    
    # Convert to dict for MongoDB
    warehouse_dict = warehouse_in_db.model_dump()
    warehouse_dict['created_at'] = warehouse_dict['created_at'].isoformat()
    warehouse_dict['updated_at'] = warehouse_dict['updated_at'].isoformat()
    
    await db.warehouses.insert_one(warehouse_dict)
    
    return WarehouseResponse(**warehouse_in_db.model_dump())


@router.put("/{warehouse_id}", response_model=WarehouseResponse)
async def update_warehouse(
    warehouse_id: str,
    warehouse_data: WarehouseUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """Update a warehouse (admin only)."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Update warehouse
    update_dict = {}
    for k, v in warehouse_data.model_dump().items():
        if v is not None:
            if k == 'storage_zones' and v:
                # Convert StorageZone models to dicts
                update_dict[k] = {zone_name: zone.model_dump() if hasattr(zone, 'model_dump') else zone 
                                  for zone_name, zone in v.items()}
            else:
                update_dict[k] = v
    
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.warehouses.update_one({"id": warehouse_id}, {"$set": update_dict})
    
    # Get updated warehouse
    updated_warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    
    if isinstance(updated_warehouse.get('created_at'), str):
        updated_warehouse['created_at'] = datetime.fromisoformat(updated_warehouse['created_at'])
    
    return updated_warehouse


@router.delete("/{warehouse_id}")
async def delete_warehouse(
    warehouse_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Delete a warehouse (admin only)."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    if warehouse.get('business_ids') and len(warehouse['business_ids']) > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete warehouse with assigned businesses"
        )
    
    await db.warehouses.delete_one({"id": warehouse_id})
    
    return {"message": "Warehouse deleted successfully"}


@router.post("/{warehouse_id}/assign-business/{business_id}")
async def assign_business_to_warehouse(
    warehouse_id: str,
    business_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Assign a business to a warehouse (admin only)."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    business = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business not found"
        )
    
    # Add business to warehouse
    if business_id not in warehouse.get('business_ids', []):
        await db.warehouses.update_one(
            {"id": warehouse_id},
            {
                "$push": {"business_ids": business_id},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
    
    # Add warehouse to business
    if warehouse_id not in business.get('warehouse_ids', []):
        await db.businesses.update_one(
            {"id": business_id},
            {
                "$push": {"warehouse_ids": warehouse_id},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
    
    return {"message": f"Business {business_id} assigned to warehouse {warehouse_id}"}


@router.delete("/{warehouse_id}/remove-business/{business_id}")
async def remove_business_from_warehouse(
    warehouse_id: str,
    business_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Remove a business from a warehouse (admin only)."""
    # Remove business from warehouse
    await db.warehouses.update_one(
        {"id": warehouse_id},
        {
            "$pull": {"business_ids": business_id},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    # Remove warehouse from business
    await db.businesses.update_one(
        {"id": business_id},
        {
            "$pull": {"warehouse_ids": warehouse_id},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"message": f"Business {business_id} removed from warehouse {warehouse_id}"}


@router.get("/{warehouse_id}/metrics")
async def get_warehouse_metrics(
    warehouse_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get detailed warehouse utilization metrics (admin only)."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Calculate utilization percentages
    floor_utilization = (warehouse.get('used_floor_space', 0) / warehouse.get('total_floor_space', 1)) * 100
    rack_utilization = (warehouse.get('used_rack_space', 0) / warehouse.get('total_rack_space', 1)) * 100
    
    # Storage zone utilization
    zone_metrics = {}
    for zone_name, zone_data in warehouse.get('storage_zones', {}).items():
        if isinstance(zone_data, dict):
            zone_metrics[zone_name] = {
                "total": zone_data.get('total', 0),
                "used": zone_data.get('used', 0),
                "utilization": (zone_data.get('used', 0) / zone_data.get('total', 1)) * 100
            }
    
    return {
        "warehouse_id": warehouse_id,
        "name": warehouse['name'],
        "floor_space": {
            "total": warehouse.get('total_floor_space', 0),
            "used": warehouse.get('used_floor_space', 0),
            "utilization_percent": round(floor_utilization, 2)
        },
        "rack_space": {
            "total": warehouse.get('total_rack_space', 0),
            "used": warehouse.get('used_rack_space', 0),
            "utilization_percent": round(rack_utilization, 2)
        },
        "storage_zones": zone_metrics,
        "loading_bays": {
            "total": warehouse.get('loading_bays', 0),
            "active": warehouse.get('active_loading_bays', 0)
        },
        "picking_locations": warehouse.get('picking_locations', 0),
        "assigned_businesses": len(warehouse.get('business_ids', []))
    }
