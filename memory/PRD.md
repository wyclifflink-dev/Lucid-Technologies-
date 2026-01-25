# EPH (Explorer Parcel Handlers) - E-Commerce Platform PRD

## Overview
EPH is a full-fledged e-commerce ecosystem for the Kenyan market, similar to Amazon. It serves manufacturers, distributors, and businesses to sell products with integrated warehousing and fulfillment services.

## Target Users
1. **Customers** - Browse and purchase products
2. **Businesses** - Onboard, list products, manage orders
3. **Admins** - Manage platform, businesses, orders, fleet, and warehouses

## Core Features

### Customer Features
- [x] Product browsing by category/industry
- [x] Product search and filtering
- [x] Shopping cart
- [x] Checkout with shipping options
- [x] M-Pesa, card, bank payment methods (UI ready)
- [x] Order insurance (BRITAM INSURANCE)
- [x] Wishlist
- [x] Order history and returns
- [x] Order tracking

### Business Features
- [x] Business registration and onboarding
- [x] Product management (create, edit, delete)
- [x] Order management
- [x] Business dashboard

### Admin Features
- [x] Admin dashboard with metrics
- [x] Business approval/suspension
- [x] Order management with vehicle assignment
- [x] Fleet management (add/edit vehicles)
- [x] Warehouse management with utilization metrics

## Technical Architecture

### Frontend
- **Framework:** React 18 with React Router
- **Styling:** Tailwind CSS
- **Components:** Shadcn UI
- **State:** React Context (Auth, Cart, Wishlist)

### Backend
- **Framework:** FastAPI (Python)
- **Database:** MongoDB
- **Authentication:** JWT-based
- **API Prefix:** `/api`

### Database Collections
- `users` - User accounts (customer, business, admin)
- `businesses` - Business profiles
- `products` - Product listings
- `orders` - Customer orders
- `fleet` - Delivery vehicles
- `warehouses` - Warehouse facilities

## API Endpoints

### Authentication (`/api/auth`)
- POST `/register` - Register new user
- POST `/login` - User login
- GET `/me` - Get current user
- POST `/logout` - Logout

### Products (`/api/products`)
- GET `/` - List products (public)
- GET `/:id` - Get product details
- POST `/` - Create product (business)
- PUT `/:id` - Update product
- DELETE `/:id` - Delete product

### Orders (`/api/orders`)
- GET `/` - List orders (filtered by role)
- GET `/:id` - Get order details
- POST `/` - Create order (customer)
- PUT `/:id` - Update order (admin)
- POST `/:id/cancel` - Cancel order
- GET `/track/:trackingNumber` - Track order (public)

### Businesses (`/api/businesses`)
- GET `/` - List approved businesses
- GET `/admin/all` - List all businesses (admin)
- GET `/my` - Get current user's business
- POST `/` - Register business
- PUT `/:id` - Update business
- POST `/:id/approve` - Approve business (admin)
- POST `/:id/suspend` - Suspend business (admin)

### Fleet (`/api/fleet`)
- GET `/` - List vehicles (admin)
- GET `/available` - List available vehicles
- POST `/` - Add vehicle
- PUT `/:id` - Update vehicle
- DELETE `/:id` - Remove vehicle
- POST `/:id/assign/:orderId` - Assign to order
- POST `/:id/release` - Release vehicle

### Warehouses (`/api/warehouses`)
- GET `/` - List warehouses (admin)
- GET `/:id` - Get warehouse details
- POST `/` - Create warehouse
- PUT `/:id` - Update warehouse
- DELETE `/:id` - Delete warehouse
- GET `/:id/metrics` - Get utilization metrics
- POST `/:id/assign-business/:businessId` - Assign business
- DELETE `/:id/remove-business/:businessId` - Remove business

## Test Credentials
- **Admin:** admin@eph.co.ke / password123
- **Customer:** customer@eph.co.ke / password123
- **Business:** business@eph.co.ke / password123

## Completed (Jan 25, 2026)

### Phase 1: Frontend (Completed Previously)
- Complete frontend UI for all user flows
- Mock data implementation
- Admin portal with separate layout
- Insurance feature (BRITAM)
- Wishlist and returns functionality

### Phase 2: Backend + Integration (Current Session)
- [x] Created complete backend API with FastAPI
- [x] MongoDB models for all entities
- [x] JWT authentication system
- [x] Full CRUD endpoints for all resources
- [x] Fixed Admin Orders "Edit Order" dialog bug
- [x] Integrated frontend Login with backend API
- [x] Integrated frontend Register with backend API  
- [x] Integrated Admin Orders page with backend API
- [x] Integrated Home page products with backend API
- [x] Database seeding endpoint
- [x] **Order Tracking Page** - Real-time visual timeline with status updates
- [x] **Fleet Management Enhancement** - Edit driver, add co-driver/conductor with phone numbers
- [x] **Driver Assignment History** - Full audit trail of driver/co-driver changes with timestamps

## Next Steps (Prioritized)

### P0 - Critical
1. Integrate remaining frontend pages with backend API:
   - Products page (list/search)
   - Product detail page
   - Cart and Checkout
   - Customer orders/returns pages
   - Business dashboard pages
   - Admin Fleet and Warehouse pages

### P1 - Important
2. Payment Integration:
   - M-Pesa API integration
   - Card payment gateway (Stripe/PayPal)

3. Insurance Integration:
   - Connect to BRITAM INSURANCE API

### P2 - Enhancement
4. Real-time features:
   - Order tracking with WebSocket
   - Push notifications

5. Analytics:
   - Sales reports
   - Inventory alerts
   - Customer insights

## Known Issues
- None currently blocking

## Files Reference
- Backend: `/app/backend/server.py`, `/app/backend/routes/`, `/app/backend/models/`
- Frontend: `/app/frontend/src/pages/`, `/app/frontend/src/services/api.js`
- Order Tracking: `/app/frontend/src/pages/OrderTracking.jsx`
- Tests: `/app/backend/tests/test_eph_api.py`
