import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Util: normaliza el usuario del backend (español) al formato que usa el frontend
const normalizeUser = (u) => ({
  id: u.id || u.id_usuario,
  username: u.username || u.nombre_usuario,
  fullname: u.fullname || u.nombre_completo,
  email: u.email || u.correo,
  roleid: u.roleid || u.id_rol,
});

// ========== LOGIN ==========
export const login = async (nombre_usuario, contrasena) => {
  try {
    // Compatibilidad: backend acepta ambos nombres (es/en)
    const payload = {
      nombre_usuario, // español
      contrasena,     // español
      // Compat por backend antiguo
      username: nombre_usuario,
      password: contrasena,
    };

    const response = await axios.post(`${API_URL}/login`, payload);
    const data = response.data;

    // Normalizar respuesta para el frontend
    const user = normalizeUser(data.user || {});
    const roleid = data.roleid || user.roleid;

    // Persistencia
    localStorage.setItem('token', data.token || 'jwt-token-mock');
    localStorage.setItem('roleid', String(roleid));
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('isAuthenticated', 'true');

    return { ...data, user, roleid };
  } catch (error) {
    console.error('Error al iniciar sesión:', error.response?.data || error.message);
    throw error;
  }
};

// ========== USER DATA ==========
export const fetchUserData = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/user/${userId}`);
    const u = response.data;
    return normalizeUser({
      id: u.id,
      username: u.username,
      fullname: u.fullname,
      email: u.email,
      roleid: u.roleid,
    });
  } catch (error) {
    console.error('Error al obtener datos del usuario:', error.response?.data || error.message);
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
const normalizeProductOut = (p) => ({
  // Lo que el backend espera (español) a partir del objeto del formulario (inglés)
  productname: p.productname,
  description: p.description,
  price: p.price,
  category: p.category,         // nombre de categoría, backend lo resuelve a id_categoria
  state: p.state || 'Disponible',
  imageUrl: p.imageUrl || '',
});

const normalizeProductIn = (p) => ({
  // Lo que el frontend usa a partir de lo que devuelve el backend
  productid: p.productid,
  productname: p.productname,
  description: p.description,
  price: p.price,
  category: p.category,
  state: p.state,
  imageUrl: p.imageUrl,
  created_at: p.created_at,
  updated_at: p.updated_at,
});

export const getProducts = async () => {
  try {
    const response = await axios.get(`${API_URL}/products`);
    return (response.data || []).map(normalizeProductIn);
  } catch (error) {
    console.error('Error obteniendo productos:', error.response?.data || error.message);
    throw error;
  }
};

export const createProduct = async (productData) => {
  try {
    const payload = normalizeProductOut(productData);
    const response = await axios.post(`${API_URL}/products`, payload);
    return response.data;
  } catch (error) {
    console.error('Error creando producto:', error.response?.data || error.message);
    throw error;
  }
};

export const updateProduct = async (productId, productData) => {
  try {
    const payload = normalizeProductOut(productData);
    const response = await axios.put(`${API_URL}/products/${productId}`, payload);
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
