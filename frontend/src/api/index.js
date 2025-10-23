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
