"""
EPH E-Commerce API Tests
Tests for authentication, products, orders, fleet, and warehouses endpoints
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_CREDS = {"email": "admin@eph.co.ke", "password": "password123", "role": "admin"}
CUSTOMER_CREDS = {"email": "customer@eph.co.ke", "password": "password123", "role": "customer"}
BUSINESS_CREDS = {"email": "business@eph.co.ke", "password": "password123", "role": "business"}


class TestHealthEndpoint:
    """Health check endpoint tests"""
    
    def test_health_check(self):
        """Test /api/health returns healthy status"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["database"] == "connected"
        print(f"✓ Health check passed: {data}")


class TestAuthEndpoints:
    """Authentication endpoint tests"""
    
    def test_admin_login(self):
        """Test admin login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == ADMIN_CREDS["email"]
        assert data["user"]["role"] == "admin"
        print(f"✓ Admin login successful: {data['user']['email']}")
    
    def test_customer_login(self):
        """Test customer login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CUSTOMER_CREDS)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "customer"
        print(f"✓ Customer login successful: {data['user']['email']}")
    
    def test_business_login(self):
        """Test business login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=BUSINESS_CREDS)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "business"
        print(f"✓ Business login successful: {data['user']['email']}")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "wrong@example.com",
            "password": "wrongpass",
            "role": "customer"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected correctly")
    
    def test_login_wrong_role(self):
        """Test login with wrong role"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@eph.co.ke",
            "password": "password123",
            "role": "customer"  # Admin trying to login as customer
        })
        assert response.status_code == 401
        print("✓ Wrong role login rejected correctly")
    
    def test_register_new_user(self):
        """Test user registration"""
        import uuid
        unique_email = f"TEST_user_{uuid.uuid4().hex[:8]}@test.com"
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": unique_email,
            "password": "testpass123",
            "name": "Test User",
            "role": "customer"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == unique_email
        print(f"✓ User registration successful: {unique_email}")
    
    def test_register_duplicate_email(self):
        """Test registration with existing email"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": "admin@eph.co.ke",  # Already exists
            "password": "testpass123",
            "name": "Duplicate User",
            "role": "customer"
        })
        assert response.status_code == 400
        print("✓ Duplicate email registration rejected correctly")


class TestProductsEndpoints:
    """Products endpoint tests"""
    
    def test_get_products(self):
        """Test getting products list (public endpoint)"""
        response = requests.get(f"{BASE_URL}/api/products")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify product structure
        product = data[0]
        assert "id" in product
        assert "name" in product
        assert "price" in product
        print(f"✓ Products list retrieved: {len(data)} products")
    
    def test_get_product_by_id(self):
        """Test getting single product"""
        # First get products list
        response = requests.get(f"{BASE_URL}/api/products")
        products = response.json()
        product_id = products[0]["id"]
        
        # Get single product
        response = requests.get(f"{BASE_URL}/api/products/{product_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == product_id
        print(f"✓ Single product retrieved: {data['name']}")
    
    def test_get_product_not_found(self):
        """Test getting non-existent product"""
        response = requests.get(f"{BASE_URL}/api/products/non-existent-id")
        assert response.status_code == 404
        print("✓ Non-existent product returns 404")
    
    def test_search_products(self):
        """Test product search"""
        response = requests.get(f"{BASE_URL}/api/products?search=Samsung")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Product search works: {len(data)} results for 'Samsung'")


class TestOrdersEndpoints:
    """Orders endpoint tests"""
    
    @pytest.fixture
    def customer_token(self):
        """Get customer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CUSTOMER_CREDS)
        return response.json()["access_token"]
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
        return response.json()["access_token"]
    
    def test_get_orders_unauthenticated(self):
        """Test orders endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/orders")
        assert response.status_code in [401, 403]  # Both are valid for unauthenticated
        print("✓ Orders endpoint requires authentication")
    
    def test_get_orders_authenticated(self, customer_token):
        """Test getting orders as customer"""
        headers = {"Authorization": f"Bearer {customer_token}"}
        response = requests.get(f"{BASE_URL}/api/orders", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Customer can view orders: {len(data)} orders")
    
    def test_create_order(self, customer_token):
        """Test creating an order"""
        headers = {"Authorization": f"Bearer {customer_token}"}
        
        # Get a product first
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product = products[0]
        
        order_data = {
            "items": [{
                "product_id": product["id"],
                "product_name": product["name"],
                "quantity": 1,
                "price": product["price"]
            }],
            "shipping_address": "123 Test Street, Nairobi, Kenya",
            "shipping_priority": "2-days",
            "payment_method": "mpesa"
        }
        
        response = requests.post(f"{BASE_URL}/api/orders", json=order_data, headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "tracking_number" in data
        assert data["status"] == "pending"
        print(f"✓ Order created: {data['id']} with tracking {data['tracking_number']}")
        return data["id"]
    
    def test_admin_get_all_orders(self, admin_token):
        """Test admin can view all orders"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/orders", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Admin can view all orders: {len(data)} orders")


class TestFleetEndpoints:
    """Fleet management endpoint tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
        return response.json()["access_token"]
    
    @pytest.fixture
    def customer_token(self):
        """Get customer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CUSTOMER_CREDS)
        return response.json()["access_token"]
    
    def test_get_fleet_unauthenticated(self):
        """Test fleet endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/fleet")
        assert response.status_code in [401, 403]  # Both are valid for unauthenticated
        print("✓ Fleet endpoint requires authentication")
    
    def test_get_fleet_non_admin(self, customer_token):
        """Test fleet endpoint requires admin role"""
        headers = {"Authorization": f"Bearer {customer_token}"}
        response = requests.get(f"{BASE_URL}/api/fleet", headers=headers)
        assert response.status_code == 403
        print("✓ Fleet endpoint requires admin role")
    
    def test_get_fleet_admin(self, admin_token):
        """Test admin can view fleet"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/fleet", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify vehicle structure
        vehicle = data[0]
        assert "id" in vehicle
        assert "vehicle_number" in vehicle
        assert "status" in vehicle
        print(f"✓ Admin can view fleet: {len(data)} vehicles")
    
    def test_get_available_vehicles(self, admin_token):
        """Test getting available vehicles"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/fleet/available", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # All returned vehicles should be available
        for vehicle in data:
            assert vehicle["status"] == "available"
        print(f"✓ Available vehicles: {len(data)}")


class TestWarehousesEndpoints:
    """Warehouse management endpoint tests"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
        return response.json()["access_token"]
    
    @pytest.fixture
    def customer_token(self):
        """Get customer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CUSTOMER_CREDS)
        return response.json()["access_token"]
    
    def test_get_warehouses_unauthenticated(self):
        """Test warehouses endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/warehouses")
        assert response.status_code in [401, 403]  # Both are valid for unauthenticated
        print("✓ Warehouses endpoint requires authentication")
    
    def test_get_warehouses_non_admin(self, customer_token):
        """Test warehouses endpoint requires admin role"""
        headers = {"Authorization": f"Bearer {customer_token}"}
        response = requests.get(f"{BASE_URL}/api/warehouses", headers=headers)
        assert response.status_code == 403
        print("✓ Warehouses endpoint requires admin role")
    
    def test_get_warehouses_admin(self, admin_token):
        """Test admin can view warehouses"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/warehouses", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify warehouse structure
        warehouse = data[0]
        assert "id" in warehouse
        assert "name" in warehouse
        assert "location" in warehouse
        print(f"✓ Admin can view warehouses: {len(data)} warehouses")
    
    def test_get_warehouse_metrics(self, admin_token):
        """Test getting warehouse metrics"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        
        # Get warehouses first
        response = requests.get(f"{BASE_URL}/api/warehouses", headers=headers)
        warehouses = response.json()
        warehouse_id = warehouses[0]["id"]
        
        # Get metrics
        response = requests.get(f"{BASE_URL}/api/warehouses/{warehouse_id}/metrics", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "floor_space" in data
        assert "rack_space" in data
        print(f"✓ Warehouse metrics retrieved for {data['name']}")


class TestOrderUpdateWorkflow:
    """Test order update workflow (admin updating status and vehicle)"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=ADMIN_CREDS)
        return response.json()["access_token"]
    
    @pytest.fixture
    def customer_token(self):
        """Get customer auth token"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json=CUSTOMER_CREDS)
        return response.json()["access_token"]
    
    def test_admin_update_order_status(self, admin_token, customer_token):
        """Test admin can update order status"""
        # Create an order first
        headers_customer = {"Authorization": f"Bearer {customer_token}"}
        headers_admin = {"Authorization": f"Bearer {admin_token}"}
        
        # Get a product
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product = products[0]
        
        # Create order
        order_data = {
            "items": [{
                "product_id": product["id"],
                "product_name": product["name"],
                "quantity": 1,
                "price": product["price"]
            }],
            "shipping_address": "456 Admin Test Street, Nairobi",
            "shipping_priority": "same-day",
            "payment_method": "card"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/orders", json=order_data, headers=headers_customer)
        assert create_response.status_code == 200
        order = create_response.json()
        order_id = order["id"]
        
        # Admin updates status (using valid status from ORDER_STATUS_VALUES)
        update_data = {"status": "confirmed"}
        update_response = requests.put(f"{BASE_URL}/api/orders/{order_id}", json=update_data, headers=headers_admin)
        assert update_response.status_code == 200
        updated_order = update_response.json()
        assert updated_order["status"] == "confirmed"
        print(f"✓ Admin updated order status to 'confirmed'")
    
    def test_admin_assign_vehicle_to_order(self, admin_token, customer_token):
        """Test admin can assign vehicle to order"""
        headers_customer = {"Authorization": f"Bearer {customer_token}"}
        headers_admin = {"Authorization": f"Bearer {admin_token}"}
        
        # Get a product
        products_response = requests.get(f"{BASE_URL}/api/products")
        products = products_response.json()
        product = products[0]
        
        # Create order
        order_data = {
            "items": [{
                "product_id": product["id"],
                "product_name": product["name"],
                "quantity": 1,
                "price": product["price"]
            }],
            "shipping_address": "789 Vehicle Test Street, Nairobi",
            "shipping_priority": "overnight",
            "payment_method": "mpesa"
        }
        
        create_response = requests.post(f"{BASE_URL}/api/orders", json=order_data, headers=headers_customer)
        order = create_response.json()
        order_id = order["id"]
        
        # Get available vehicles
        fleet_response = requests.get(f"{BASE_URL}/api/fleet/available", headers=headers_admin)
        vehicles = fleet_response.json()
        
        if len(vehicles) > 0:
            vehicle_id = vehicles[0]["id"]
            
            # Assign vehicle
            update_data = {"assigned_vehicle": vehicle_id, "status": "in-transit-shipper"}
            update_response = requests.put(f"{BASE_URL}/api/orders/{order_id}", json=update_data, headers=headers_admin)
            assert update_response.status_code == 200
            updated_order = update_response.json()
            assert updated_order["assigned_vehicle"] == vehicle_id
            print(f"✓ Admin assigned vehicle {vehicle_id} to order")
        else:
            print("⚠ No available vehicles to test assignment")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
