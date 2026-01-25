from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(
    title="EPH E-Commerce API",
    description="Explorer Parcel Handlers - Kenya E-Commerce Platform API",
    version="1.0.0"
)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Import and configure routes
from routes import auth, products, orders, businesses, fleet, warehouses, driver_history, warehouse_inventory

# Set database reference for all route modules
auth.set_database(db)
products.set_database(db)
orders.set_database(db)
businesses.set_database(db)
fleet.set_database(db)
warehouses.set_database(db)
driver_history.set_database(db)
warehouse_inventory.set_database(db)

# Include route routers
api_router.include_router(auth.router)
api_router.include_router(products.router)
api_router.include_router(orders.router)
api_router.include_router(businesses.router)
api_router.include_router(fleet.router)
api_router.include_router(warehouses.router)
api_router.include_router(driver_history.router)
api_router.include_router(warehouse_inventory.router)


@api_router.get("/")
async def root():
    return {"message": "EPH E-Commerce API", "version": "1.0.0"}


@api_router.get("/health")
async def health_check():
    """Health check endpoint."""
    try:
        # Check MongoDB connection
        await db.command('ping')
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        return {"status": "unhealthy", "database": str(e)}


@api_router.post("/seed")
async def seed_database():
    """Seed the database with initial data for testing."""
    from utils.auth import get_password_hash
    from datetime import datetime, timezone
    import uuid
    
    # Check if data already exists
    existing_users = await db.users.count_documents({})
    if existing_users > 0:
        return {"message": "Database already has data. Skipping seed."}
    
    now = datetime.now(timezone.utc).isoformat()
    
    # Create admin user
    admin_user = {
        "id": str(uuid.uuid4()),
        "email": "admin@eph.co.ke",
        "name": "EPH Admin",
        "role": "admin",
        "hashed_password": get_password_hash("password123"),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
        "business_id": None
    }
    
    # Create customer user
    customer_user = {
        "id": str(uuid.uuid4()),
        "email": "customer@eph.co.ke",
        "name": "John Doe",
        "role": "customer",
        "hashed_password": get_password_hash("password123"),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
        "business_id": None
    }
    
    # Create business owner user
    business_user_id = str(uuid.uuid4())
    business_id = str(uuid.uuid4())
    business_user = {
        "id": business_user_id,
        "email": "business@eph.co.ke",
        "name": "TechHub Owner",
        "role": "business",
        "hashed_password": get_password_hash("password123"),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
        "business_id": business_id
    }
    
    await db.users.insert_many([admin_user, customer_user, business_user])
    
    # Create businesses
    businesses_data = [
        {
            "id": business_id,
            "name": "TechHub Kenya",
            "email": "contact@techhub.co.ke",
            "industry": "Electronics & Technology",
            "shipping_model": "both",
            "location": "Nairobi",
            "description": "Leading electronics retailer in Kenya",
            "owner_id": business_user_id,
            "status": "approved",
            "created_at": now,
            "updated_at": now,
            "warehouse_ids": []
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Fashion Boutique",
            "email": "info@fashionboutique.co.ke",
            "industry": "Fashion & Apparel",
            "shipping_model": "direct",
            "location": "Mombasa",
            "description": "Premium fashion boutique",
            "owner_id": str(uuid.uuid4()),
            "status": "approved",
            "created_at": now,
            "updated_at": now,
            "warehouse_ids": []
        }
    ]
    
    await db.businesses.insert_many(businesses_data)
    
    # Create products
    products_data = [
        {
            "id": str(uuid.uuid4()),
            "name": "Samsung Galaxy S24",
            "description": "Latest Samsung flagship phone with advanced AI features",
            "price": 85000,
            "category": "Phones & Tablets",
            "industry": "Electronics & Technology",
            "business_id": business_id,
            "business_name": "TechHub Kenya",
            "stock": 25,
            "images": ["https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500"],
            "is_active": True,
            "rating": 4.5,
            "reviews_count": 120,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "name": "MacBook Pro 16\"",
            "description": "Powerful laptop for professionals with M3 chip",
            "price": 250000,
            "category": "Computers",
            "industry": "Electronics & Technology",
            "business_id": business_id,
            "business_name": "TechHub Kenya",
            "stock": 10,
            "images": ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500"],
            "is_active": True,
            "rating": 4.8,
            "reviews_count": 85,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Wireless Earbuds",
            "description": "High-quality sound with noise cancellation",
            "price": 8500,
            "category": "Electronics",
            "industry": "Electronics & Technology",
            "business_id": business_id,
            "business_name": "TechHub Kenya",
            "stock": 100,
            "images": ["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500"],
            "is_active": True,
            "rating": 4.6,
            "reviews_count": 350,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Smart Watch",
            "description": "Fitness tracker with heart rate monitor",
            "price": 15000,
            "category": "Electronics",
            "industry": "Electronics & Technology",
            "business_id": business_id,
            "business_name": "TechHub Kenya",
            "stock": 40,
            "images": ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500"],
            "is_active": True,
            "rating": 4.4,
            "reviews_count": 180,
            "created_at": now,
            "updated_at": now
        }
    ]
    
    await db.products.insert_many(products_data)
    
    # Create fleet vehicles
    fleet_data = [
        {
            "id": "VEH-001",
            "vehicle_number": "KCA 123A",
            "type": "Van",
            "status": "available",
            "driver": "Peter Mwangi",
            "driver_phone": "+254712345678",
            "co_driver": "James Kamau",
            "co_driver_phone": "+254723456789",
            "capacity": "1000kg",
            "location": "Nairobi Warehouse",
            "current_order": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "VEH-002",
            "vehicle_number": "KBZ 456B",
            "type": "Truck",
            "status": "available",
            "driver": "Mary Wanjiku",
            "driver_phone": "+254734567890",
            "co_driver": "John Otieno",
            "co_driver_phone": "+254745678901",
            "capacity": "5000kg",
            "location": "Nairobi Warehouse",
            "current_order": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "VEH-003",
            "vehicle_number": "KCB 789C",
            "type": "Motorcycle",
            "status": "maintenance",
            "driver": "David Omondi",
            "driver_phone": "+254756789012",
            "co_driver": None,
            "co_driver_phone": None,
            "capacity": "50kg",
            "location": "Service Center",
            "current_order": None,
            "created_at": now,
            "updated_at": now
        }
    ]
    
    await db.fleet.insert_many(fleet_data)
    
    # Create warehouses with Kenya locations
    warehouses_data = [
        {
            "id": "WH-001",
            "name": "Nairobi Sorting Centre",
            "location": "Industrial Area, Nairobi",
            "location_type": "sorting_centre",
            "capacity": "15000 items",
            "current_stock": 8500,
            "total_floor_space": 20000,
            "used_floor_space": 14000,
            "total_rack_space": 6000,
            "used_rack_space": 4200,
            "storage_zones": {
                "ambient": {"total": 10000, "used": 7000},
                "refrigerated": {"total": 2000, "used": 1400},
                "hazardous": {"total": 500, "used": 300}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - Electronics", "rack_count": 15, "bins_per_rack": 6, "levels_per_rack": 4},
                {"aisle_id": "B", "name": "Aisle B - Fashion", "rack_count": 12, "bins_per_rack": 8, "levels_per_rack": 3},
                {"aisle_id": "C", "name": "Aisle C - Home & Living", "rack_count": 10, "bins_per_rack": 5, "levels_per_rack": 4},
                {"aisle_id": "D", "name": "Aisle D - Perishables", "rack_count": 8, "bins_per_rack": 4, "levels_per_rack": 3},
                {"aisle_id": "E", "name": "Aisle E - Bulk Storage", "rack_count": 6, "bins_per_rack": 3, "levels_per_rack": 2}
            ],
            "picking_locations": 350,
            "loading_bays": 16,
            "active_loading_bays": 12,
            "business_ids": [business_id],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-002",
            "name": "KPCU Distribution Centre",
            "location": "Haile Selassie Avenue, Nairobi",
            "location_type": "distribution_centre",
            "capacity": "8000 items",
            "current_stock": 4500,
            "total_floor_space": 10000,
            "used_floor_space": 6500,
            "total_rack_space": 3500,
            "used_rack_space": 2275,
            "storage_zones": {
                "ambient": {"total": 6000, "used": 3900},
                "refrigerated": {"total": 1200, "used": 780},
                "hazardous": {"total": 300, "used": 195}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - General", "rack_count": 10, "bins_per_rack": 5, "levels_per_rack": 3},
                {"aisle_id": "B", "name": "Aisle B - Express", "rack_count": 8, "bins_per_rack": 6, "levels_per_rack": 3},
                {"aisle_id": "C", "name": "Aisle C - Outbound Staging", "rack_count": 6, "bins_per_rack": 4, "levels_per_rack": 2}
            ],
            "picking_locations": 180,
            "loading_bays": 10,
            "active_loading_bays": 7,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-003",
            "name": "Afya Centre Hub",
            "location": "Tom Mboya Street, Nairobi CBD",
            "location_type": "distribution_centre",
            "capacity": "3000 items",
            "current_stock": 1800,
            "total_floor_space": 4000,
            "used_floor_space": 2600,
            "total_rack_space": 1500,
            "used_rack_space": 975,
            "storage_zones": {
                "ambient": {"total": 2500, "used": 1625},
                "refrigerated": {"total": 400, "used": 260},
                "hazardous": {"total": 100, "used": 65}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - Pickup Orders", "rack_count": 6, "bins_per_rack": 5, "levels_per_rack": 3},
                {"aisle_id": "B", "name": "Aisle B - Returns", "rack_count": 4, "bins_per_rack": 4, "levels_per_rack": 2}
            ],
            "picking_locations": 90,
            "loading_bays": 4,
            "active_loading_bays": 3,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-004",
            "name": "Haile Selassie Warehouse",
            "location": "Haile Selassie Avenue, Nairobi",
            "location_type": "warehouse",
            "capacity": "6000 items",
            "current_stock": 3200,
            "total_floor_space": 8000,
            "used_floor_space": 4800,
            "total_rack_space": 2800,
            "used_rack_space": 1680,
            "storage_zones": {
                "ambient": {"total": 5000, "used": 3000},
                "refrigerated": {"total": 800, "used": 480},
                "hazardous": {"total": 200, "used": 120}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - Inbound", "rack_count": 8, "bins_per_rack": 5, "levels_per_rack": 3},
                {"aisle_id": "B", "name": "Aisle B - Storage", "rack_count": 10, "bins_per_rack": 6, "levels_per_rack": 4},
                {"aisle_id": "C", "name": "Aisle C - Outbound", "rack_count": 6, "bins_per_rack": 4, "levels_per_rack": 3}
            ],
            "picking_locations": 144,
            "loading_bays": 8,
            "active_loading_bays": 5,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-005",
            "name": "Mombasa Warehouse",
            "location": "Changamwe, Mombasa",
            "location_type": "warehouse",
            "capacity": "10000 items",
            "current_stock": 5600,
            "total_floor_space": 12000,
            "used_floor_space": 7200,
            "total_rack_space": 4500,
            "used_rack_space": 2700,
            "storage_zones": {
                "ambient": {"total": 8000, "used": 4800},
                "refrigerated": {"total": 1500, "used": 900},
                "hazardous": {"total": 500, "used": 300}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - Port Incoming", "rack_count": 12, "bins_per_rack": 6, "levels_per_rack": 4},
                {"aisle_id": "B", "name": "Aisle B - General Storage", "rack_count": 10, "bins_per_rack": 5, "levels_per_rack": 4},
                {"aisle_id": "C", "name": "Aisle C - Coastal Dispatch", "rack_count": 8, "bins_per_rack": 5, "levels_per_rack": 3}
            ],
            "picking_locations": 240,
            "loading_bays": 12,
            "active_loading_bays": 8,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-006",
            "name": "Kisumu Distribution Centre",
            "location": "Kisumu CBD, Kisumu",
            "location_type": "distribution_centre",
            "capacity": "5000 items",
            "current_stock": 2800,
            "total_floor_space": 6000,
            "used_floor_space": 3600,
            "total_rack_space": 2200,
            "used_rack_space": 1320,
            "storage_zones": {
                "ambient": {"total": 4000, "used": 2400},
                "refrigerated": {"total": 800, "used": 480},
                "hazardous": {"total": 200, "used": 120}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - Western Region", "rack_count": 8, "bins_per_rack": 5, "levels_per_rack": 3},
                {"aisle_id": "B", "name": "Aisle B - Lake Region", "rack_count": 6, "bins_per_rack": 4, "levels_per_rack": 3}
            ],
            "picking_locations": 120,
            "loading_bays": 6,
            "active_loading_bays": 4,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "WH-007",
            "name": "Kisii Fulfilment Centre",
            "location": "Kisii Town, Kisii",
            "location_type": "warehouse",
            "capacity": "3000 items",
            "current_stock": 1500,
            "total_floor_space": 4000,
            "used_floor_space": 2000,
            "total_rack_space": 1400,
            "used_rack_space": 700,
            "storage_zones": {
                "ambient": {"total": 2500, "used": 1250},
                "refrigerated": {"total": 400, "used": 200},
                "hazardous": {"total": 100, "used": 50}
            },
            "aisles": [
                {"aisle_id": "A", "name": "Aisle A - South Nyanza", "rack_count": 6, "bins_per_rack": 4, "levels_per_rack": 3},
                {"aisle_id": "B", "name": "Aisle B - Highlands", "rack_count": 5, "bins_per_rack": 4, "levels_per_rack": 3}
            ],
            "picking_locations": 72,
            "loading_bays": 4,
            "active_loading_bays": 2,
            "business_ids": [],
            "created_at": now,
            "updated_at": now
        }
    ]
    
    await db.warehouses.insert_many(warehouses_data)
    
    return {
        "message": "Database seeded successfully",
        "data": {
            "users": 3,
            "businesses": 2,
            "products": 4,
            "vehicles": 3,
            "warehouses": 7
        },
        "credentials": {
            "admin": {"email": "admin@eph.co.ke", "password": "password123"},
            "customer": {"email": "customer@eph.co.ke", "password": "password123"},
            "business": {"email": "business@eph.co.ke", "password": "password123"}
        }
    }


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
