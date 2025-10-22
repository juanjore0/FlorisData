import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// ========== LOGIN ==========
export const login = async (nombre_usuario, contrasena) => {
  try {
    // Enviar sólo formato español para evitar duplicidad
    const payload = {
      nombre_usuario,
      contrasena,
    };

    const response = await axios.post(`${API_URL}/login`, payload);
    const data = response.data;

    // Persistencia
    localStorage.setItem('token', data.token || 'jwt-token-mock');
    localStorage.setItem('roleid', String(data.roleid));
    localStorage.setItem('user', JSON.stringify(data.user || {}));
    localStorage.setItem('isAuthenticated', 'true');

    return data;
  } catch (error) {
    console.error('[translate:Error al iniciar sesión:]', error.response?.data || error.message);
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

export const getCategories = async () => {
  try {
    const response = await axios.get(`${API_URL}/categories`);
    // Normaliza a lo que espera el frontend en Products.jsx (usa c.name || c.category allí)
    return (response.data || []).map(c => ({
      categoryid: c.categoryid,
      name: c.categoryname,     // alias 'name' para tu uso en UI
      category: c.categoryname, // compat para el filtro que usa p.category
      description: c.description,
      state: c.state,
      created_at: c.created_at,
    }));
  } catch (error) {
    console.error('Error obteniendo categorías:', error.response?.data || error.message);
    throw error;
  }
};
