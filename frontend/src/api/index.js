import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 🔒 INTERCEPTOR: Envía el ID del usuario autenticado en cada petición
api.interceptors.request.use((config) => {
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  if (usuario.id_usuario) {
    config.headers['X-User-Id'] = usuario.id_usuario;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// ========== LOGIN ==========
export const login = async (nombre_usuario, contrasena) => {
  try {
    const payload = { nombre_usuario, contrasena };
    const response = await api.post('/login', payload);
    const data = response.data;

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
    const response = await api.get(`/user/${userId}`);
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

    // Para FormData, necesitamos enviar X-User-Id manualmente
    const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
    const headers = {
      'Content-Type': 'multipart/form-data',
    };
    if (usuario.id_usuario) {
      headers['X-User-Id'] = usuario.id_usuario;
    }

    const response = await axios.post(`${API_URL}/upload-image`, formData, { headers });
    
    return response.data;
  } catch (error) {
    console.error('Error subiendo imagen:', error.response?.data || error.message);
    throw error;
  }
};

// ========== USUARIOS CRUD ==========
export const getUsers = async () => {
  try {
    const response = await api.get('/users');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo usuarios:', error.response?.data || error.message);
    throw error;
  }
};

export const createUser = async (userData) => {
  try {
    const response = await api.post('/users', userData);
    return response.data;
  } catch (error) {
    console.error('Error creando usuario:', error.response?.data || error.message);
    throw error;
  }
};

export const updateUser = async (userId, userData) => {
  try {
    const response = await api.put(`/users/${userId}`, userData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando usuario:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteUser = async (userId) => {
  try {
    const response = await api.delete(`/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando usuario:', error.response?.data || error.message);
    throw error;
  }
};

export const getRoles = async () => {
  try {
    const response = await api.get('/roles');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo roles:', error.response?.data || error.message);
    throw error;
  }
};

// ========== PRODUCTS CRUD ==========
export const getProducts = async () => {
  try {
    const response = await api.get('/products');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo productos:', error.response?.data || error.message);
    throw error;
  }
};

export const createProduct = async (productData) => {
  try {
    const response = await api.post('/products', productData);
    return response.data;
  } catch (error) {
    console.error('Error creando producto:', error.response?.data || error.message);
    throw error;
  }
};

export const updateProduct = async (productId, productData) => {
  try {
    const response = await api.put(`/products/${productId}`, productData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando producto:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteProduct = async (productId) => {
  try {
    const response = await api.delete(`/products/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando producto:', error.response?.data || error.message);
    throw error;
  }
};


// ========== INVENTARIO CRUD ==========
export const getInventory = async (showDeleted = false) => {
  try {
    const response = await api.get(`/inventory?show_deleted=${showDeleted}`);
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const getInventoryMovements = async () => {
  try {
    const response = await api.get('/inventory/movements');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo movimientos de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const createInventoryItem = async (itemData) => {
  try {
    const response = await api.post('/inventory', itemData);
    return response.data;
  } catch (error) {
    console.error('Error creando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const updateInventoryItem = async (itemId, itemData) => {
  try {
    // Ya no es necesario pasar id_usuario manualmente, el backend lo obtiene del header
    const payload = {
      ...itemData,
      motivo: itemData.motivo || 'Edición manual de inventario'
    };
    
    const response = await api.put(`/inventory/${itemId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Error actualizando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteInventoryItem = async (itemId) => {
  try {
    const response = await api.delete(`/inventory/${itemId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando movimiento de inventario:', error.response?.data || error.message);
    throw error;
  } 
};

// ========== LOCATIONS & PROVIDERS & STATES ==========
export const getLocations = async () => {
  try {
    const response = await api.get('/locations');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo sedes:', error.response?.data || error.message);
    throw error;
  }
};

export const getProviders = async () => {
  try {
    const response = await api.get('/providers');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo proveedores:', error.response?.data || error.message);
    throw error;
  }
};

export const createInventoryMovement = async (movementData) => {
  try {
    const response = await api.post('/inventory/movement', movementData);
    return response.data;
  } catch (error) {
    console.error('Error registrando movimiento:', error.response?.data || error.message);
    throw error;
  }
};

// ========== PROVEEDORES CRUD ==========
export const createProvider = async (providerData) => {
  try {
    const response = await api.post('/providers', providerData);
    return response.data;
  } catch (error) {
    console.error('Error creando proveedor:', error.response?.data || error.message);
    throw error;
  }
};

export const updateProvider = async (providerId, providerData) => {
  try {
    const response = await api.put(`/providers/${providerId}`, providerData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando proveedor:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteProvider = async (providerId) => {
  try {
    const response = await api.delete(`/providers/${providerId}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando proveedor:', error.response?.data || error.message);
    throw error;
  }
};

// ========== CLIENTES CRUD ==========
export const getCustomers = async () => {
  try {
    const response = await api.get('/customers');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo clientes:', error.response?.data || error.message);
    throw error;
  }
};

export const createCustomer = async (customerData) => {
  try {
    const response = await api.post('/customers', customerData);
    return response.data;
  } catch (error) {
    console.error('Error creando cliente:', error.response?.data || error.message);
    throw error;
  }
};

export const updateCustomer = async (customerId, customerData) => {
  try {
    const response = await api.put(`/customers/${customerId}`, customerData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando cliente:', error.response?.data || error.message);
    throw error;
  }
};

// ========== VENTAS/SALES CRUD ==========
export const getSales = async () => {
  try {
    const response = await api.get('/sales');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo ventas:', error.response?.data || error.message);
    throw error;
  }
};

export const getSale = async (saleId) => {
  try {
    const response = await api.get(`/sales/${saleId}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo venta:', error.response?.data || error.message);
    throw error;
  }
};

export const createSale = async (saleData) => {
  try {
    const response = await api.post('/sales', saleData);
    return response.data;
  } catch (error) {
    console.error('Error creando venta:', error.response?.data || error.message);
    throw error;
  }
};

export const updateSale = async (saleId, saleData) => {
  try {
    const response = await api.put(`/sales/${saleId}`, saleData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando venta:', error.response?.data || error.message);
    throw error;
  }
};

export const cancelSale = async (saleId, data = {}) => {
  try {
    // Ya no es necesario pasar id_usuario, el backend lo obtiene automáticamente
    const response = await api.post(`/sales/${saleId}/cancel`, data);
    return response.data;
  } catch (error) {
    console.error('Error cancelando venta:', error.response?.data || error.message);
    throw error;
  }
};

// ========== PEDIDOS CRUD ==========
export const getOrders = async () => {
  try {
    const response = await api.get('/orders');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo pedidos:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrder = async (orderId) => {
  try {
    const response = await api.get(`/orders/${orderId}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const createOrder = async (orderData) => {
  try {
    const response = await api.post('/orders', orderData);
    return response.data;
  } catch (error) {
    console.error('Error creando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const updateOrder = async (orderId, orderData) => {
  try {
    const response = await api.put(`/orders/${orderId}`, orderData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const completeOrder = async (orderId, data = {}) => {
  try {
    const response = await api.post(`/orders/${orderId}/complete`, data);
    return response.data;
  } catch (error) {
    console.error('Error completando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const cancelOrder = async (orderId) => {
  try {
    const response = await api.post(`/orders/${orderId}/cancel`);
    return response.data;
  } catch (error) {
    console.error('Error cancelando pedido:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrderReminders = async () => {
  try {
    const response = await api.get('/orders/reminders');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo recordatorios:', error.response?.data || error.message);
    throw error;
  }
};

// ========== CITAS/APPOINTMENTS CRUD ==========
export const getAppointments = async () => {
  try {
    const response = await api.get('/appointments');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo citas:', error.response?.data || error.message);
    throw error;
  }
};

export const getAppointment = async (appointmentId) => {
  try {
    const response = await api.get(`/appointments/${appointmentId}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo cita:', error.response?.data || error.message);
    throw error;
  }
};

export const createAppointment = async (appointmentData) => {
  try {
    const response = await api.post('/appointments', appointmentData);
    return response.data;
  } catch (error) {
    console.error('Error creando cita:', error.response?.data || error.message);
    throw error;
  }
};

export const updateAppointment = async (appointmentId, appointmentData) => {
  try {
    const response = await api.put(`/appointments/${appointmentId}`, appointmentData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando cita:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteAppointment = async (appointmentId, data = {}) => {
  try {
    const response = await api.delete(`/appointments/${appointmentId}`, { data });
    return response.data;
  } catch (error) {
    console.error('Error cancelando cita:', error.response?.data || error.message);
    throw error;
  }
};

export const getAppointmentReminders = async () => {
  try {
    const response = await api.get('/appointments/reminders');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo recordatorios de citas:', error.response?.data || error.message);
    throw error;
  }
};

// ========== ALERTAS/DASHBOARD ==========
export const getUpcomingAppointments = async () => {
  try {
    const response = await api.get('/alerts/upcoming-appointments');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo citas próximas:', error.response?.data || error.message);
    throw error;
  }
};

export const getLowStock = async () => {
  try {
    const response = await api.get('/alerts/low-stock');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo productos con bajo stock:', error.response?.data || error.message);
    throw error;
  }
};

export const getUpcomingOrders = async () => {
  try {
    const response = await api.get('/alerts/upcoming-orders');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo pedidos próximos:', error.response?.data || error.message);
    throw error;
  }
};

export const getAlertsSummary = async () => {
  try {
    const response = await api.get('/alerts/summary');
    return response.data || {};
  } catch (error) {
    console.error('Error obteniendo resumen de alertas:', error.response?.data || error.message);
    throw error;
  }
};

// ========== 📊 ANALYTICS ==========
export const getSalesByMonth = async () => {
  try {
    const response = await api.get('/analytics/sales-by-month');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo ventas por mes:', error.response?.data || error.message);
    throw error;
  }
};

export const getTopProducts = async () => {
  try {
    const response = await api.get('/analytics/top-products');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo top productos:', error.response?.data || error.message);
    throw error;
  }
};

export const getSalesByLocation = async () => {
  try {
    const response = await api.get('/analytics/sales-by-location');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo ventas por sede:', error.response?.data || error.message);
    throw error;
  }
};

export const getOrdersStatus = async () => {
  try {
    const response = await api.get('/analytics/orders-status');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo estado de pedidos:', error.response?.data || error.message);
    throw error;
  }
};

export const getPaymentMethods = async () => {
  try {
    const response = await api.get('/analytics/payment-methods');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo métodos de pago:', error.response?.data || error.message);
    throw error;
  }
};

export const getAnalyticsSummary = async () => {
  try {
    const response = await api.get('/analytics/summary');
    return response.data || {};
  } catch (error) {
    console.error('Error obteniendo resumen de analytics:', error.response?.data || error.message);
    throw error;
  }
};

// ========== DASHBOARD ==========
export const getDashboardStats = async () => {
  try {
    const response = await api.get('/dashboard/stats');
    return response.data || {};
  } catch (error) {
    console.error('Error obteniendo estadísticas del dashboard:', error.response?.data || error.message);
    throw error;
  }
};

// ========== SEDES ==========
export const createLocation = async (locationData) => {
  try {
    const response = await api.post('/locations', locationData);
    return response.data;
  } catch (error) {
    console.error('Error creando sede:', error.response?.data || error.message);
    throw error;
  }
};

export const updateLocation = async (id, locationData) => {
  try {
    const response = await api.put(`/locations/${id}`, locationData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando sede:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteLocation = async (id) => {
  try {
    const response = await api.delete(`/locations/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando sede:', error.response?.data || error.message);
    throw error;
  }
};

// ========== CATEGORÍAS ==========
export const getCategories = async () => {
  try {
    const response = await api.get('/categories');
    return response.data || [];
  } catch (error) {
    console.error('Error obteniendo categorías:', error.response?.data || error.message);
    throw error;
  }
};

export const createCategory = async (categoryData) => {
  try {
    const response = await api.post('/categories', categoryData);
    return response.data;
  } catch (error) {
    console.error('Error creando categoría:', error.response?.data || error.message);
    throw error;
  }
};

export const updateCategory = async (id, categoryData) => {
  try {
    const response = await api.put(`/categories/${id}`, categoryData);
    return response.data;
  } catch (error) {
    console.error('Error actualizando categoría:', error.response?.data || error.message);
    throw error;
  }
};

export const deleteCategory = async (id) => {
  try {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error eliminando categoría:', error.response?.data || error.message);
    throw error;
  }
};


// ========== EXPORTACIÓN DE REPORTES ==========

const downloadFile = (response, filename) => {
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// PROVEEDORES
export const exportProvidersPDF = async () => {
  const response = await api.get('/export/providers/pdf', { responseType: 'blob' });
  downloadFile(response, `proveedores_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportProvidersExcel = async () => {
  const response = await api.get('/export/providers/excel', { responseType: 'blob' });
  downloadFile(response, `proveedores_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// PRODUCTOS
export const exportProductsPDF = async () => {
  const response = await api.get('/export/products/pdf', { responseType: 'blob' });
  downloadFile(response, `productos_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportProductsExcel = async () => {
  const response = await api.get('/export/products/excel', { responseType: 'blob' });
  downloadFile(response, `productos_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// INVENTARIO
export const exportInventoryPDF = async () => {
  const response = await api.get('/export/inventory/pdf', { responseType: 'blob' });
  downloadFile(response, `inventario_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportInventoryExcel = async () => {
  const response = await api.get('/export/inventory/excel', { responseType: 'blob' });
  downloadFile(response, `inventario_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// VENTAS
export const exportSalesPDF = async () => {
  const response = await api.get('/export/sales/pdf', { responseType: 'blob' });
  downloadFile(response, `ventas_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportSalesExcel = async () => {
  const response = await api.get('/export/sales/excel', { responseType: 'blob' });
  downloadFile(response, `ventas_${new Date().toISOString().split('T')[0]}.xlsx`);
};


// Exportar instancia por si necesitas usarla directamente
export default api;
