import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// ========== LOGIN ==========
export const login = async (username, password) => {
  try {
    const response = await axios.post(`${API_URL}/login`, { username, password });
    return response.data;
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    throw error;
  }
};

// ========== OBTENER DATOS DEL USUARIO ==========
export const fetchUserData = async (userId) => {
  try {
    const response = await axios.get(`${API_URL}/user/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error al obtener datos del usuario:', error.response?.data || error.message);
    throw error;
  }
};


