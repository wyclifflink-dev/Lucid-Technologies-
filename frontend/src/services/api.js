// API Service for EPH E-Commerce Platform

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Helper function to handle API responses
const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || 'An error occurred');
  }
  return data;
};

// Get stored token
const getToken = () => localStorage.getItem('token');

// Auth headers helper
const authHeaders = () => ({
  'Content-Type': 'application/json',
  ...(getToken() && { 'Authorization': `Bearer ${getToken()}` })
});

// ==================== AUTH API ====================

export const authAPI = {
  login: async (email, password, role) => {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role })
    });
    return handleResponse(response);
  },

  register: async (email, password, name, role) => {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name, role })
    });
    return handleResponse(response);
  },

  getMe: async () => {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  logout: async () => {
    const response = await fetch(`${API_URL}/api/auth/logout`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

// ==================== PRODUCTS API ====================

export const productsAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/products${queryString ? `?${queryString}` : ''}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/api/products/${id}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  },

  create: async (productData) => {
    const response = await fetch(`${API_URL}/api/products`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(productData)
    });
    return handleResponse(response);
  },

  update: async (id, productData) => {
    const response = await fetch(`${API_URL}/api/products/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(productData)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_URL}/api/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getCategories: async () => {
    const response = await fetch(`${API_URL}/api/products/categories/list`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  },

  getIndustries: async () => {
    const response = await fetch(`${API_URL}/api/products/industries/list`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  }
};

// ==================== ORDERS API ====================

export const ordersAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/orders${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/api/orders/${id}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  create: async (orderData) => {
    const response = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(orderData)
    });
    return handleResponse(response);
  },

  update: async (id, orderData) => {
    const response = await fetch(`${API_URL}/api/orders/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(orderData)
    });
    return handleResponse(response);
  },

  cancel: async (id) => {
    const response = await fetch(`${API_URL}/api/orders/${id}/cancel`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  track: async (trackingNumber) => {
    const response = await fetch(`${API_URL}/api/orders/track/${trackingNumber}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  }
};

// ==================== BUSINESSES API ====================

export const businessesAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/businesses${queryString ? `?${queryString}` : ''}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/api/businesses/${id}`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(response);
  },

  getMyBusiness: async () => {
    const response = await fetch(`${API_URL}/api/businesses/my`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  create: async (businessData) => {
    const response = await fetch(`${API_URL}/api/businesses`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(businessData)
    });
    return handleResponse(response);
  },

  update: async (id, businessData) => {
    const response = await fetch(`${API_URL}/api/businesses/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(businessData)
    });
    return handleResponse(response);
  },

  // Admin only
  getAllAdmin: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/businesses/admin/all${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  approve: async (id) => {
    const response = await fetch(`${API_URL}/api/businesses/${id}/approve`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  suspend: async (id) => {
    const response = await fetch(`${API_URL}/api/businesses/${id}/suspend`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

// ==================== FLEET API ====================

export const fleetAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/fleet${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getAvailable: async () => {
    const response = await fetch(`${API_URL}/api/fleet/available`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/api/fleet/${id}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  create: async (vehicleData) => {
    const response = await fetch(`${API_URL}/api/fleet`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(vehicleData)
    });
    return handleResponse(response);
  },

  update: async (id, vehicleData) => {
    const response = await fetch(`${API_URL}/api/fleet/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(vehicleData)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_URL}/api/fleet/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  assignToOrder: async (vehicleId, orderId) => {
    const response = await fetch(`${API_URL}/api/fleet/${vehicleId}/assign/${orderId}`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  release: async (vehicleId) => {
    const response = await fetch(`${API_URL}/api/fleet/${vehicleId}/release`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

// ==================== DRIVER HISTORY API ====================

export const driverHistoryAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/driver-history${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getVehicleHistory: async (vehicleId) => {
    const response = await fetch(`${API_URL}/api/driver-history/vehicle/${vehicleId}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getRecent: async (limit = 20) => {
    const response = await fetch(`${API_URL}/api/driver-history/recent?limit=${limit}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getStats: async () => {
    const response = await fetch(`${API_URL}/api/driver-history/stats`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

// ==================== WAREHOUSES API ====================

export const warehousesAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/warehouses${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_URL}/api/warehouses/${id}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  create: async (warehouseData) => {
    const response = await fetch(`${API_URL}/api/warehouses`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(warehouseData)
    });
    return handleResponse(response);
  },

  update: async (id, warehouseData) => {
    const response = await fetch(`${API_URL}/api/warehouses/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(warehouseData)
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_URL}/api/warehouses/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getMetrics: async (id) => {
    const response = await fetch(`${API_URL}/api/warehouses/${id}/metrics`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  assignBusiness: async (warehouseId, businessId) => {
    const response = await fetch(`${API_URL}/api/warehouses/${warehouseId}/assign-business/${businessId}`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  removeBusiness: async (warehouseId, businessId) => {
    const response = await fetch(`${API_URL}/api/warehouses/${warehouseId}/remove-business/${businessId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

// ==================== WAREHOUSE INVENTORY API ====================

export const warehouseInventoryAPI = {
  // Items
  getItems: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/warehouse-inventory/items${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getItem: async (itemId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/items/${itemId}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  createItem: async (itemData) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/items`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(itemData)
    });
    return handleResponse(response);
  },

  updateItem: async (itemId, itemData) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/items/${itemId}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(itemData)
    });
    return handleResponse(response);
  },

  deleteItem: async (itemId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/items/${itemId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  // Inbound
  getInbound: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/warehouse-inventory/inbound${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  createInbound: async (movementData) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/inbound`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(movementData)
    });
    return handleResponse(response);
  },

  processInbound: async (movementId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/inbound/${movementId}/process`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  // Outbound
  getOutbound: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${API_URL}/api/warehouse-inventory/outbound${queryString ? `?${queryString}` : ''}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  createOutbound: async (movementData) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/outbound`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(movementData)
    });
    return handleResponse(response);
  },

  pickOutbound: async (movementId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/outbound/${movementId}/pick`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  shipOutbound: async (movementId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/outbound/${movementId}/ship`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  // Locations
  getLocations: async (warehouseId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/locations/${warehouseId}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  },

  getStats: async (warehouseId) => {
    const response = await fetch(`${API_URL}/api/warehouse-inventory/stats/${warehouseId}`, {
      headers: authHeaders()
    });
    return handleResponse(response);
  }
};

export default {
  auth: authAPI,
  products: productsAPI,
  orders: ordersAPI,
  businesses: businessesAPI,
  fleet: fleetAPI,
  driverHistory: driverHistoryAPI,
  warehouses: warehousesAPI,
  warehouseInventory: warehouseInventoryAPI
};
