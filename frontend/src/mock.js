// Mock data for EPH E-commerce Platform

export const mockIndustries = [
  'Electronics & Technology',
  'Fashion & Apparel',
  'Food & Beverages',
  'Health & Beauty',
  'Home & Furniture',
  'Sports & Fitness',
  'Books & Stationery',
  'Automotive',
  'Agriculture',
  'Toys & Games'
];

export const mockCategories = [
  'Electronics',
  'Phones & Tablets',
  'Computers',
  'Fashion',
  'Beauty',
  'Home & Kitchen',
  'Sports',
  'Books',
  'Groceries',
  'Furniture'
];

export const mockBusinesses = [
  {
    id: '1',
    name: 'TechHub Kenya',
    email: 'contact@techhub.co.ke',
    industry: 'Electronics & Technology',
    shippingModel: 'both',
    status: 'approved',
    location: 'Nairobi',
    createdAt: '2024-01-15'
  },
  {
    id: '2',
    name: 'Fashion Boutique',
    email: 'info@fashionboutique.co.ke',
    industry: 'Fashion & Apparel',
    shippingModel: 'direct',
    status: 'approved',
    location: 'Mombasa',
    createdAt: '2024-02-20'
  },
  {
    id: '3',
    name: 'Fresh Groceries Ltd',
    email: 'support@freshgroceries.co.ke',
    industry: 'Food & Beverages',
    shippingModel: 'warehousing',
    status: 'pending',
    location: 'Kisumu',
    createdAt: '2024-03-10'
  }
];

export const mockProducts = [
  {
    id: '1',
    name: 'Samsung Galaxy S24',
    description: 'Latest Samsung flagship phone with advanced AI features',
    price: 85000,
    category: 'Phones & Tablets',
    industry: 'Electronics & Technology',
    businessId: '1',
    businessName: 'TechHub Kenya',
    stock: 25,
    images: ['https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500'],
    rating: 4.5,
    reviews: 120
  },
  {
    id: '2',
    name: 'MacBook Pro 16"',
    description: 'Powerful laptop for professionals with M3 chip',
    price: 250000,
    category: 'Computers',
    industry: 'Electronics & Technology',
    businessId: '1',
    businessName: 'TechHub Kenya',
    stock: 10,
    images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500'],
    rating: 4.8,
    reviews: 85
  },
  {
    id: '3',
    name: 'Nike Air Max Sneakers',
    description: 'Comfortable and stylish sneakers for everyday wear',
    price: 12000,
    category: 'Fashion',
    industry: 'Fashion & Apparel',
    businessId: '2',
    businessName: 'Fashion Boutique',
    stock: 50,
    images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'],
    rating: 4.3,
    reviews: 200
  },
  {
    id: '4',
    name: 'Wireless Earbuds',
    description: 'High-quality sound with noise cancellation',
    price: 8500,
    category: 'Electronics',
    industry: 'Electronics & Technology',
    businessId: '1',
    businessName: 'TechHub Kenya',
    stock: 100,
    images: ['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500'],
    rating: 4.6,
    reviews: 350
  },
  {
    id: '5',
    name: 'Leather Handbag',
    description: 'Elegant genuine leather handbag for women',
    price: 6500,
    category: 'Fashion',
    industry: 'Fashion & Apparel',
    businessId: '2',
    businessName: 'Fashion Boutique',
    stock: 30,
    images: ['https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500'],
    rating: 4.7,
    reviews: 95
  },
  {
    id: '6',
    name: 'Smart Watch',
    description: 'Fitness tracker with heart rate monitor',
    price: 15000,
    category: 'Electronics',
    industry: 'Electronics & Technology',
    businessId: '1',
    businessName: 'TechHub Kenya',
    stock: 40,
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500'],
    rating: 4.4,
    reviews: 180
  }
];

export const mockOrders = [
  {
    id: 'ORD-001',
    customerId: 'cust-1',
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    items: [
      { productId: '1', productName: 'Samsung Galaxy S24', quantity: 1, price: 85000 }
    ],
    subtotal: 85000,
    shippingFee: 500,
    total: 85500,
    shippingAddress: 'Nairobi CBD, Kenya',
    shippingPriority: 'overnight',
    paymentMethod: 'mpesa',
    status: 'pending',
    createdAt: '2024-03-15T10:30:00Z'
  },
  {
    id: 'ORD-002',
    customerId: 'cust-2',
    customerName: 'Jane Smith',
    customerEmail: 'jane@example.com',
    items: [
      { productId: '3', productName: 'Nike Air Max Sneakers', quantity: 2, price: 12000 },
      { productId: '5', productName: 'Leather Handbag', quantity: 1, price: 6500 }
    ],
    subtotal: 30500,
    shippingFee: 0,
    total: 30500,
    shippingAddress: 'Mombasa, Kenya',
    shippingPriority: '2-days',
    paymentMethod: 'card',
    status: 'in-transit-delivery',
    createdAt: '2024-03-14T14:20:00Z',
    trackingNumber: 'EPH-TRK-12345',
    assignedVehicle: 'VEH-002'
  }
];

// Order status options with descriptions
export const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending', description: 'Order placed, awaiting processing', color: 'yellow' },
  { value: 'confirmed', label: 'Confirmed', description: 'Order confirmed and being prepared', color: 'blue' },
  { value: 'in-transit-shipper', label: 'In Transit to Shipper', description: 'Vehicle en route to pickup location', color: 'indigo' },
  { value: 'collected', label: 'Collected from Shipper', description: 'Package collected from business', color: 'purple' },
  { value: 'in-transit-sorting', label: 'In Transit to Sorting Center', description: 'Package moving to sorting facility', color: 'violet' },
  { value: 'at-sorting-center', label: 'At Sorting Center', description: 'Package at sorting facility', color: 'pink' },
  { value: 'in-transit-delivery', label: 'In Transit to Delivery', description: 'Out for delivery to customer', color: 'cyan' },
  { value: 'out-for-delivery', label: 'Out for Delivery', description: 'Final delivery in progress', color: 'teal' },
  { value: 'delivered', label: 'Delivered', description: 'Successfully delivered to customer', color: 'green' },
  { value: 'failed-delivery', label: 'Failed Delivery', description: 'Delivery attempt unsuccessful', color: 'orange' },
  { value: 'returned', label: 'Returned', description: 'Package returned to sender', color: 'red' },
  { value: 'cancelled', label: 'Cancelled', description: 'Order cancelled', color: 'gray' }
];

export const mockFleetVehicles = [
  {
    id: 'VEH-001',
    vehicleNumber: 'KCA 123A',
    type: 'Van',
    status: 'available',
    driver: 'Peter Mwangi',
    capacity: '1000kg',
    location: 'Nairobi Warehouse'
  },
  {
    id: 'VEH-002',
    vehicleNumber: 'KBZ 456B',
    type: 'Truck',
    status: 'in-transit',
    driver: 'Mary Wanjiku',
    capacity: '5000kg',
    location: 'En route to Mombasa',
    currentOrder: 'ORD-002'
  },
  {
    id: 'VEH-003',
    vehicleNumber: 'KCB 789C',
    type: 'Motorcycle',
    status: 'maintenance',
    driver: 'David Omondi',
    capacity: '50kg',
    location: 'Service Center'
  }
];

export const mockWarehouses = [
  {
    id: 'WH-001',
    name: 'Nairobi Central Warehouse',
    location: 'Industrial Area, Nairobi',
    capacity: '10000 items',
    currentStock: 7500,
    businesses: ['1', '3'],
    // Space utilization metrics
    totalFloorSpace: 15000, // in square meters
    usedFloorSpace: 11250,
    totalRackSpace: 5000, // in pallet positions
    usedRackSpace: 3750,
    storageZones: {
      ambient: { total: 8000, used: 6000 },
      refrigerated: { total: 1500, used: 1200 },
      hazardous: { total: 500, used: 300 }
    },
    pickingLocations: 250,
    loadingBays: 12,
    activeLoadingBays: 8
  },
  {
    id: 'WH-002',
    name: 'Mombasa Warehouse',
    location: 'Changamwe, Mombasa',
    capacity: '5000 items',
    currentStock: 3200,
    businesses: ['1'],
    // Space utilization metrics
    totalFloorSpace: 8000, // in square meters
    usedFloorSpace: 5120,
    totalRackSpace: 2500, // in pallet positions
    usedRackSpace: 1600,
    storageZones: {
      ambient: { total: 4000, used: 2560 },
      refrigerated: { total: 800, used: 512 },
      hazardous: { total: 200, used: 128 }
    },
    pickingLocations: 120,
    loadingBays: 6,
    activeLoadingBays: 4
  }
];

export const shippingPriorities = [
  { value: 'same-day', label: 'Same Day Delivery', baseFee: 1500 },
  { value: 'overnight', label: 'Overnight Delivery', baseFee: 800 },
  { value: '2-days', label: '2 Business Days', baseFee: 500 },
  { value: '5-days', label: 'Up to 5 Business Days', baseFee: 300 }
];

export const paymentMethods = [
  { value: 'mpesa', label: 'M-Pesa' },
  { value: 'card', label: 'Credit/Debit Card' },
  { value: 'bank', label: 'Bank Transfer' }
];