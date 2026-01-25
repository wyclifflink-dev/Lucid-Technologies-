from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
import uuid
from models.warehouse_inventory import (
    WarehouseItemCreate, WarehouseItemUpdate, WarehouseItemInDB, WarehouseItemResponse,
    InboundMovementCreate, OutboundMovementCreate, MovementInDB, MovementResponse,
    MovementItemBase, AisleConfig
)
from models.user import TokenData
from utils.dependencies import require_admin

router = APIRouter(prefix="/warehouse-inventory", tags=["Warehouse Inventory"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


def generate_item_number() -> str:
    """Generate unique item/parcel number"""
    return f"ITM-{uuid.uuid4().hex[:8].upper()}"


def generate_location_code(aisle: str, rack: str, bin: str, level: str = None) -> str:
    """Generate location code from components"""
    code = f"{aisle}-{rack}-{bin}"
    if level:
        code += f"-L{level}"
    return code


# ==================== WAREHOUSE ITEMS ====================

@router.get("/items", response_model=List[WarehouseItemResponse])
async def get_warehouse_items(
    warehouse_id: Optional[str] = None,
    aisle: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get warehouse items with optional filtering."""
    query = {}
    
    if warehouse_id:
        query["warehouse_id"] = warehouse_id
    if aisle:
        query["aisle"] = aisle
    if status:
        query["status"] = status
    if search:
        query["$or"] = [
            {"item_number": {"$regex": search, "$options": "i"}},
            {"product_name": {"$regex": search, "$options": "i"}},
            {"location_code": {"$regex": search, "$options": "i"}}
        ]
    
    cursor = db.warehouse_items.find(query, {"_id": 0}).skip(skip).limit(limit).sort("received_at", -1)
    items = await cursor.to_list(length=limit)
    
    for item in items:
        if isinstance(item.get('received_at'), str):
            item['received_at'] = datetime.fromisoformat(item['received_at'])
    
    return items


@router.get("/items/{item_id}", response_model=WarehouseItemResponse)
async def get_warehouse_item(
    item_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get a single warehouse item by ID or item number."""
    item = await db.warehouse_items.find_one(
        {"$or": [{"id": item_id}, {"item_number": item_id}]}, 
        {"_id": 0}
    )
    
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )
    
    if isinstance(item.get('received_at'), str):
        item['received_at'] = datetime.fromisoformat(item['received_at'])
    
    return item


@router.post("/items", response_model=WarehouseItemResponse)
async def create_warehouse_item(
    item_data: WarehouseItemCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Add an item to warehouse inventory with location assignment."""
    # Verify warehouse exists
    warehouse = await db.warehouses.find_one({"id": item_data.warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Generate item number if not provided
    item_number = item_data.item_number or generate_item_number()
    
    # Check if item number already exists
    existing = await db.warehouse_items.find_one({"item_number": item_number}, {"_id": 0})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Item number already exists"
        )
    
    location_code = generate_location_code(
        item_data.aisle, item_data.rack, item_data.bin, item_data.level
    )
    
    item_in_db = WarehouseItemInDB(
        **item_data.model_dump(exclude={'item_number'}),
        item_number=item_number,
        warehouse_name=warehouse['name'],
        location_code=location_code
    )
    
    # Convert to dict for MongoDB
    item_dict = item_in_db.model_dump()
    item_dict['received_at'] = item_dict['received_at'].isoformat()
    item_dict['updated_at'] = item_dict['updated_at'].isoformat()
    
    await db.warehouse_items.insert_one(item_dict)
    
    return WarehouseItemResponse(**item_in_db.model_dump())


@router.put("/items/{item_id}", response_model=WarehouseItemResponse)
async def update_warehouse_item(
    item_id: str,
    item_data: WarehouseItemUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """Update item location or status."""
    item = await db.warehouse_items.find_one(
        {"$or": [{"id": item_id}, {"item_number": item_id}]}, 
        {"_id": 0}
    )
    
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )
    
    update_dict = {k: v for k, v in item_data.model_dump().items() if v is not None}
    
    # Recalculate location code if location changed
    if any(k in update_dict for k in ['aisle', 'rack', 'bin', 'level']):
        aisle = update_dict.get('aisle', item['aisle'])
        rack = update_dict.get('rack', item['rack'])
        bin_num = update_dict.get('bin', item['bin'])
        level = update_dict.get('level', item.get('level'))
        update_dict['location_code'] = generate_location_code(aisle, rack, bin_num, level)
    
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.warehouse_items.update_one({"id": item['id']}, {"$set": update_dict})
    
    updated_item = await db.warehouse_items.find_one({"id": item['id']}, {"_id": 0})
    
    if isinstance(updated_item.get('received_at'), str):
        updated_item['received_at'] = datetime.fromisoformat(updated_item['received_at'])
    
    return updated_item


@router.delete("/items/{item_id}")
async def delete_warehouse_item(
    item_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Remove an item from warehouse inventory."""
    result = await db.warehouse_items.delete_one(
        {"$or": [{"id": item_id}, {"item_number": item_id}]}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )
    
    return {"message": "Item removed from inventory"}


# ==================== INBOUND MOVEMENTS ====================

@router.get("/inbound", response_model=List[MovementResponse])
async def get_inbound_movements(
    warehouse_id: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get inbound movements/receipts."""
    query = {"movement_type": "inbound"}
    
    if warehouse_id:
        query["warehouse_id"] = warehouse_id
    if status:
        query["status"] = status
    
    cursor = db.warehouse_movements.find(query, {"_id": 0}).skip(skip).limit(limit).sort("created_at", -1)
    movements = await cursor.to_list(length=limit)
    
    for movement in movements:
        if isinstance(movement.get('created_at'), str):
            movement['created_at'] = datetime.fromisoformat(movement['created_at'])
        if isinstance(movement.get('processed_at'), str):
            movement['processed_at'] = datetime.fromisoformat(movement['processed_at'])
        if isinstance(movement.get('completed_at'), str):
            movement['completed_at'] = datetime.fromisoformat(movement['completed_at'])
    
    return movements


@router.post("/inbound", response_model=MovementResponse)
async def create_inbound_movement(
    movement_data: InboundMovementCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Create a new inbound receipt/movement."""
    # Verify warehouse
    warehouse = await db.warehouses.find_one({"id": movement_data.warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Get admin user info
    admin_user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    admin_name = admin_user.get('name', 'Unknown') if admin_user else 'Unknown'
    
    # Generate reference number if not provided
    reference = movement_data.reference_number or f"INB-{uuid.uuid4().hex[:8].upper()}"
    
    movement_in_db = MovementInDB(
        movement_type="inbound",
        warehouse_id=movement_data.warehouse_id,
        warehouse_name=warehouse['name'],
        source=movement_data.source,
        reference_number=reference,
        items=movement_data.items,
        total_items=sum(item.quantity for item in movement_data.items),
        created_by=current_user.user_id,
        created_by_name=admin_name,
        notes=movement_data.notes
    )
    
    # Convert to dict for MongoDB
    movement_dict = movement_in_db.model_dump()
    movement_dict['created_at'] = movement_dict['created_at'].isoformat()
    movement_dict['items'] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in movement_dict['items']]
    
    await db.warehouse_movements.insert_one(movement_dict)
    
    return MovementResponse(**movement_in_db.model_dump())


@router.post("/inbound/{movement_id}/process")
async def process_inbound_movement(
    movement_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Process inbound movement - add items to inventory."""
    movement = await db.warehouse_movements.find_one({"id": movement_id, "movement_type": "inbound"}, {"_id": 0})
    
    if not movement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inbound movement not found"
        )
    
    if movement['status'] != 'pending':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Movement already {movement['status']}"
        )
    
    # Get admin info
    admin_user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    admin_name = admin_user.get('name', 'Unknown') if admin_user else 'Unknown'
    
    # Get warehouse
    warehouse = await db.warehouses.find_one({"id": movement['warehouse_id']}, {"_id": 0})
    
    # Add items to inventory
    now = datetime.now(timezone.utc).isoformat()
    items_to_insert = []
    
    for item in movement['items']:
        item_number = item.get('item_number') or generate_item_number()
        location_code = generate_location_code(
            item.get('aisle', 'A'),
            item.get('rack', '01'),
            item.get('bin', '001'),
            item.get('level')
        )
        
        warehouse_item = {
            "id": str(uuid.uuid4()),
            "item_number": item_number,
            "product_id": item.get('product_id'),
            "product_name": item['product_name'],
            "quantity": item['quantity'],
            "order_id": None,
            "business_id": item.get('business_id'),
            "business_name": item.get('business_name'),
            "warehouse_id": movement['warehouse_id'],
            "warehouse_name": warehouse['name'],
            "aisle": item.get('aisle', 'A'),
            "rack": item.get('rack', '01'),
            "bin": item.get('bin', '001'),
            "level": item.get('level'),
            "location_code": location_code,
            "status": "in_storage",
            "received_at": now,
            "updated_at": now
        }
        items_to_insert.append(warehouse_item)
    
    if items_to_insert:
        await db.warehouse_items.insert_many(items_to_insert)
    
    # Update movement status
    await db.warehouse_movements.update_one(
        {"id": movement_id},
        {"$set": {
            "status": "completed",
            "processed_by": current_user.user_id,
            "processed_by_name": admin_name,
            "processed_at": now,
            "completed_at": now
        }}
    )
    
    return {
        "message": f"Inbound movement processed. {len(items_to_insert)} items added to inventory.",
        "items_added": len(items_to_insert)
    }


# ==================== OUTBOUND MOVEMENTS ====================

@router.get("/outbound", response_model=List[MovementResponse])
async def get_outbound_movements(
    warehouse_id: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get outbound movements/shipments."""
    query = {"movement_type": "outbound"}
    
    if warehouse_id:
        query["warehouse_id"] = warehouse_id
    if status:
        query["status"] = status
    
    cursor = db.warehouse_movements.find(query, {"_id": 0}).skip(skip).limit(limit).sort("created_at", -1)
    movements = await cursor.to_list(length=limit)
    
    for movement in movements:
        if isinstance(movement.get('created_at'), str):
            movement['created_at'] = datetime.fromisoformat(movement['created_at'])
        if isinstance(movement.get('processed_at'), str):
            movement['processed_at'] = datetime.fromisoformat(movement['processed_at'])
        if isinstance(movement.get('completed_at'), str):
            movement['completed_at'] = datetime.fromisoformat(movement['completed_at'])
    
    return movements


@router.post("/outbound", response_model=MovementResponse)
async def create_outbound_movement(
    movement_data: OutboundMovementCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Create a new outbound pick/ship order."""
    # Verify warehouse
    warehouse = await db.warehouses.find_one({"id": movement_data.warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Get admin user info
    admin_user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    admin_name = admin_user.get('name', 'Unknown') if admin_user else 'Unknown'
    
    # Generate reference number if not provided
    reference = movement_data.reference_number or f"OUT-{uuid.uuid4().hex[:8].upper()}"
    
    movement_in_db = MovementInDB(
        movement_type="outbound",
        warehouse_id=movement_data.warehouse_id,
        warehouse_name=warehouse['name'],
        destination=movement_data.destination,
        order_id=movement_data.order_id,
        reference_number=reference,
        items=movement_data.items,
        total_items=sum(item.quantity for item in movement_data.items),
        created_by=current_user.user_id,
        created_by_name=admin_name,
        notes=movement_data.notes
    )
    
    # Mark items as reserved
    for item in movement_data.items:
        if item.item_number:
            await db.warehouse_items.update_one(
                {"item_number": item.item_number},
                {"$set": {"status": "reserved", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
    
    # Convert to dict for MongoDB
    movement_dict = movement_in_db.model_dump()
    movement_dict['created_at'] = movement_dict['created_at'].isoformat()
    movement_dict['items'] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in movement_dict['items']]
    
    await db.warehouse_movements.insert_one(movement_dict)
    
    return MovementResponse(**movement_in_db.model_dump())


@router.post("/outbound/{movement_id}/pick")
async def pick_outbound_items(
    movement_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Mark items as picked for outbound movement."""
    movement = await db.warehouse_movements.find_one({"id": movement_id, "movement_type": "outbound"}, {"_id": 0})
    
    if not movement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Outbound movement not found"
        )
    
    if movement['status'] not in ['pending', 'processing']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Movement already {movement['status']}"
        )
    
    # Get admin info
    admin_user = await db.users.find_one({"id": current_user.user_id}, {"_id": 0})
    admin_name = admin_user.get('name', 'Unknown') if admin_user else 'Unknown'
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Mark items as picked
    for item in movement['items']:
        if item.get('item_number'):
            await db.warehouse_items.update_one(
                {"item_number": item['item_number']},
                {"$set": {"status": "picked", "updated_at": now}}
            )
    
    # Update movement status
    await db.warehouse_movements.update_one(
        {"id": movement_id},
        {"$set": {
            "status": "processing",
            "processed_by": current_user.user_id,
            "processed_by_name": admin_name,
            "processed_at": now
        }}
    )
    
    return {"message": "Items picked successfully"}


@router.post("/outbound/{movement_id}/ship")
async def ship_outbound_movement(
    movement_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Complete outbound movement - mark items as shipped."""
    movement = await db.warehouse_movements.find_one({"id": movement_id, "movement_type": "outbound"}, {"_id": 0})
    
    if not movement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Outbound movement not found"
        )
    
    if movement['status'] == 'completed':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Movement already completed"
        )
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Mark items as shipped and remove from inventory
    for item in movement['items']:
        if item.get('item_number'):
            await db.warehouse_items.update_one(
                {"item_number": item['item_number']},
                {"$set": {"status": "shipped", "updated_at": now}}
            )
    
    # Update movement status
    await db.warehouse_movements.update_one(
        {"id": movement_id},
        {"$set": {
            "status": "completed",
            "completed_at": now
        }}
    )
    
    return {"message": "Outbound movement completed. Items shipped."}


# ==================== WAREHOUSE LOCATIONS ====================

@router.get("/locations/{warehouse_id}")
async def get_warehouse_locations(
    warehouse_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get all locations and their occupancy in a warehouse."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Get all items in this warehouse
    items = await db.warehouse_items.find(
        {"warehouse_id": warehouse_id, "status": {"$in": ["in_storage", "reserved"]}},
        {"_id": 0}
    ).to_list(length=1000)
    
    # Build location map
    location_map = {}
    for item in items:
        loc_code = item['location_code']
        if loc_code not in location_map:
            location_map[loc_code] = {
                "aisle": item['aisle'],
                "rack": item['rack'],
                "bin": item['bin'],
                "level": item.get('level'),
                "items": [],
                "total_quantity": 0
            }
        location_map[loc_code]['items'].append({
            "item_number": item['item_number'],
            "product_name": item['product_name'],
            "quantity": item['quantity'],
            "status": item['status']
        })
        location_map[loc_code]['total_quantity'] += item['quantity']
    
    # Get aisles from warehouse config
    aisles = warehouse.get('aisles', [])
    
    return {
        "warehouse_id": warehouse_id,
        "warehouse_name": warehouse['name'],
        "aisles": aisles,
        "locations": location_map,
        "total_items": len(items),
        "total_locations_used": len(location_map)
    }


@router.get("/stats/{warehouse_id}")
async def get_warehouse_inventory_stats(
    warehouse_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Get inventory statistics for a warehouse."""
    warehouse = await db.warehouses.find_one({"id": warehouse_id}, {"_id": 0})
    if not warehouse:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Warehouse not found"
        )
    
    # Count items by status
    pipeline = [
        {"$match": {"warehouse_id": warehouse_id}},
        {"$group": {"_id": "$status", "count": {"$sum": 1}, "total_qty": {"$sum": "$quantity"}}}
    ]
    status_counts = {}
    async for doc in db.warehouse_items.aggregate(pipeline):
        status_counts[doc['_id']] = {"count": doc['count'], "quantity": doc['total_qty']}
    
    # Count items by aisle
    pipeline = [
        {"$match": {"warehouse_id": warehouse_id, "status": {"$in": ["in_storage", "reserved"]}}},
        {"$group": {"_id": "$aisle", "count": {"$sum": 1}, "total_qty": {"$sum": "$quantity"}}}
    ]
    aisle_counts = {}
    async for doc in db.warehouse_items.aggregate(pipeline):
        aisle_counts[doc['_id']] = {"count": doc['count'], "quantity": doc['total_qty']}
    
    # Pending inbound/outbound
    pending_inbound = await db.warehouse_movements.count_documents({
        "warehouse_id": warehouse_id,
        "movement_type": "inbound",
        "status": "pending"
    })
    
    pending_outbound = await db.warehouse_movements.count_documents({
        "warehouse_id": warehouse_id,
        "movement_type": "outbound",
        "status": {"$in": ["pending", "processing"]}
    })
    
    return {
        "warehouse_id": warehouse_id,
        "warehouse_name": warehouse['name'],
        "items_by_status": status_counts,
        "items_by_aisle": aisle_counts,
        "pending_inbound": pending_inbound,
        "pending_outbound": pending_outbound
    }
