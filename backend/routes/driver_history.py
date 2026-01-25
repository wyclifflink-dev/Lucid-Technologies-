from fastapi import APIRouter, HTTPException, status, Depends, Query
from datetime import datetime, timezone
from typing import List, Optional
from models.driver_history import DriverAssignmentCreate, DriverAssignmentInDB, DriverAssignmentResponse
from models.user import TokenData
from utils.dependencies import require_admin

router = APIRouter(prefix="/driver-history", tags=["Driver Assignment History"])

# Database reference will be set from server.py
db = None

def set_database(database):
    global db
    db = database


@router.get("", response_model=List[DriverAssignmentResponse])
async def get_all_history(
    vehicle_id: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get driver assignment history, optionally filtered by vehicle."""
    query = {}
    
    if vehicle_id:
        query["vehicle_id"] = vehicle_id
    
    cursor = db.driver_history.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    history = await cursor.to_list(length=limit)
    
    # Convert datetime strings back to datetime objects
    for record in history:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    return history


@router.get("/vehicle/{vehicle_id}", response_model=List[DriverAssignmentResponse])
async def get_vehicle_history(
    vehicle_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: TokenData = Depends(require_admin)
):
    """Get driver assignment history for a specific vehicle."""
    cursor = db.driver_history.find(
        {"vehicle_id": vehicle_id}, 
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit)
    
    history = await cursor.to_list(length=limit)
    
    for record in history:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    return history


@router.get("/recent", response_model=List[DriverAssignmentResponse])
async def get_recent_changes(
    limit: int = Query(20, ge=1, le=50),
    current_user: TokenData = Depends(require_admin)
):
    """Get the most recent driver assignment changes across all vehicles."""
    cursor = db.driver_history.find({}, {"_id": 0}).sort("created_at", -1).limit(limit)
    history = await cursor.to_list(length=limit)
    
    for record in history:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    return history


@router.post("", response_model=DriverAssignmentResponse)
async def create_history_record(
    record_data: DriverAssignmentCreate,
    current_user: TokenData = Depends(require_admin)
):
    """Create a new driver assignment history record (internal use)."""
    record_in_db = DriverAssignmentInDB(**record_data.model_dump())
    
    # Convert to dict for MongoDB
    record_dict = record_in_db.model_dump()
    record_dict['created_at'] = record_dict['created_at'].isoformat()
    
    await db.driver_history.insert_one(record_dict)
    
    return DriverAssignmentResponse(**record_in_db.model_dump())


@router.get("/stats")
async def get_driver_history_stats(
    current_user: TokenData = Depends(require_admin)
):
    """Get statistics about driver assignment changes."""
    # Total changes
    total_changes = await db.driver_history.count_documents({})
    
    # Changes by type
    pipeline = [
        {"$group": {"_id": "$change_type", "count": {"$sum": 1}}}
    ]
    changes_by_type = {}
    async for doc in db.driver_history.aggregate(pipeline):
        changes_by_type[doc['_id']] = doc['count']
    
    # Recent changes count (last 7 days)
    seven_days_ago = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    recent_count = await db.driver_history.count_documents({
        "created_at": {"$gte": seven_days_ago.isoformat()}
    })
    
    # Most changed vehicles
    pipeline = [
        {"$group": {"_id": "$vehicle_number", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]
    most_changed = []
    async for doc in db.driver_history.aggregate(pipeline):
        most_changed.append({"vehicle": doc['_id'], "changes": doc['count']})
    
    return {
        "total_changes": total_changes,
        "changes_by_type": changes_by_type,
        "recent_changes_7_days": recent_count,
        "most_changed_vehicles": most_changed
    }
