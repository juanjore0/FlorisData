import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// ========== LOGIN ==========
export const login = async (nombre_usuario, contrasena) => {
  try {
    const payload = { nombre_usuario, contrasena };
    const response = await axios.post(`${API_URL}/login`, payload);
    const data = response.data;

    // Guardar datos del login
    localStorage.setItem('token', data.token || 'jwt-token-mock');
    localStorage.setItem('usuario', JSON.stringify(data.usuario || {}));
    localStorage.setItem('id_rol', String(data.usuario?.id_rol || ''));
    localStorage.setItem('isAuthenticated', 'true');

    return data;
  } catch (error) {
    console.error('Error al iniciar sesión:', error.response?.data || error.message);
    throw error;
  }
};

// ========== USER DATA ==========
export const fetchUserData = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/user/${userId}`);
    return response.data || {};
  } catch (error) {
    console.error('Error obteniendo datos del usuario:', error.response?.data || error.message);
    throw error;
  }
};

// ========== IMAGE UPLOAD ==========
export const uploadImage = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await axios.post(`${API_URL}/upload-image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data; // { success, filename, url }
  } catch (error) {
    console.error('Error subiendo imagen:', error.response?.data || error.message);
    throw error;
  }
};

// ========== PRODUCTS CRUD ==========
export const getProducts = async () => {
  try {
    const response = await axios.get(`${API_URL}/products`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo productos:', error.response?.data || error.message);
    throw error;
  }
};

export const createProduct = async (productData) => {
  try {
    const response = await axios.post(`${API_URL}/products`, productData);
    return response.data;
  } catch (error) {
    console.error('Error creando producto:', error.response?.data || error.message);
    throw error;
  }
};

export const updateProduct = async (productId, productData) => {
  try {
    const response = await axios.put(`${API_URL}/products/${productId}`, productData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando producto:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteProduct = async (productId) => {
  try {
    const response = await axios.delete(`${API_URL}/products/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando producto:', error.response?.data || error.message);
    throw error;
  }
};

// ========== CATEGORIES ==========
export const getCategories = async () => {
  try {
    const response = await axios.get(`${API_URL}/categories`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo categorías:', error.response?.data || error.message);
    throw error;
  }
};

// ========== INVENTARIO CRUD ==========
export const getInventory = async () => {
  try {
    const response = await axios.get(`${API_URL}/inventory`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const getInventoryMovements = async () => {
  try {
    const response = await axios.get(`${API_URL}/inventory/movements`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo movimientos de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const createInventoryItem = async (itemData) => {
  try {
    const response = await axios.post(`${API_URL}/inventory`, itemData);
    return response.data;
  } catch (error) {
    console.error('Error creando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const updateInventoryItem = async (itemId, itemData) => {
  try {
    const response = await axios.put(`${API_URL}/inventory/${itemId}`, itemData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteInventoryItem = async (itemId) => {
  try {
    const response = await axios.delete(`${API_URL}/inventory/${itemId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  } 
};
// ========== LOCATIONS & PROVIDERS & STATES ==========
export const getLocations = async () => {
  try {
    const response = await axios.get(`${API_URL}/locations`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo sedes:', error.response?.data || error.message);
    throw error;
  }
};

export const getProviders = async () => {
  try {
    const response = await axios.get(`${API_URL}/providers`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo proveedores:', error.response?.data || error.message);
    throw error;
  }
};


// Agregar esta función a tu api.js
export const createInventoryMovement = async (movementData) => {
  try {
    const response = await axios.post(`${API_URL}/inventory/movement`, movementData);
    return response.data;
  } catch (error) {
    console.error('Error registrando movimiento:', error.response?.data || error.message);
    throw error;
  }
};


// ========== PROVEEDORES CRUD ==========
export const createProvider = async (providerData) => {
  try {
    const response = await axios.post(`${API_URL}/providers`, providerData);
    return response.data;
  } catch (error) {
    console.error('Error creando proveedor:', error.response?.data || error.message);
    throw error;
  }
};

export const updateProvider = async (providerId, providerData) => {
  try {
    const response = await axios.put(`${API_URL}/providers/${providerId}`, providerData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando proveedor:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteProvider = async (providerId) => {
  try {
    const response = await axios.delete(`${API_URL}/providers/${providerId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando proveedor:', error.response?.data || error.message);
    throw error;
  }
};


// ========== CLIENTES CRUD ==========
export const getCustomers = async () => {
  try {
    const response = await axios.get(`${API_URL}/customers`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo clientes:', error.response?.data || error.message);
    throw error;
  }
};

export const createCustomer = async (customerData) => {
  try {
    const response = await axios.post(`${API_URL}/customers`, customerData);
    return response.data;
  } catch (error) {
    console.error('Error creando cliente:', error.response?.data || error.message);
    throw error;
  }
};

export const updateCustomer = async (customerId, customerData) => {
  try {
    const response = await axios.put(`${API_URL}/customers/${customerId}`, customerData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando cliente:', error.response?.data || error.message);
    throw error;
  }
};

// ========== VENTAS/SALES CRUD ==========
export const getSales = async () => {
  try {
    const response = await axios.get(`${API_URL}/sales`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo ventas:', error.response?.data || error.message);
    throw error;
  }
};

export const getSale = async (saleId) => {
  try {
    const response = await axios.get(`${API_URL}/sales/${saleId}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo venta:', error.response?.data || error.message);
    throw error;
  }
};

export const createSale = async (saleData) => {
  try {
    const response = await axios.post(`${API_URL}/sales`, saleData);
    return response.data;
  } catch (error) {
    console.error('Error creando venta:', error.response?.data || error.message);
    throw error;
  }
};

export const updateSale = async (saleId, saleData) => {
  try {
    const response = await axios.put(`${API_URL}/sales/${saleId}`, saleData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando venta:', error.response?.data || error.message);
    throw error;
  }
};

export const cancelSale = async (saleId, data) => {
  try {
    const response = await axios.post(`${API_URL}/sales/${saleId}/cancel`, data);
    return response.data;
  } catch (error) {
    console.error('Error cancelando venta:', error.response?.data || error.message);
    throw error;
  }
};


// ========== PEDIDOS CRUD ==========
export const getOrders = async () => {
  try {
    const response = await axios.get(`${API_URL}/orders`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo pedidos:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrder = async (orderId) => {
  try {
    const response = await axios.get(`${API_URL}/orders/${orderId}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const createOrder = async (orderData) => {
  try {
    const response = await axios.post(`${API_URL}/orders`, orderData);
    return response.data;
  } catch (error) {
    console.error('Error creando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const updateOrder = async (orderId, orderData) => {
  try {
    const response = await axios.put(`${API_URL}/orders/${orderId}`, orderData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const completeOrder = async (orderId, data) => {
  try {
    const response = await axios.post(`${API_URL}/orders/${orderId}/complete`, data);
    return response.data;
  } catch (error) {
    console.error('Error completando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const cancelOrder = async (orderId) => {
  try {
    const response = await axios.post(`${API_URL}/orders/${orderId}/cancel`);
    return response.data;
  } catch (error) {
    console.error('Error cancelando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrderReminders = async () => {
  try {
    const response = await axios.get(`${API_URL}/orders/reminders`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo recordatorios:', error.response?.data || error.message);
    throw error;
  }
};
