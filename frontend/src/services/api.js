import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Crear instancia de axios
const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para añadir token automáticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores de autenticación
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Funciones de autenticación
export const auth = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (email, password, name) => api.post('/auth/register', { email, password, name }),
  getProfile: () => api.get('/auth/profile'),
  verify: () => api.get('/auth/verify'),
};

// Funciones de dispositivos
export const devices = {
  // Nueva función para obtener dispositivos directamente del usuario
  getDevices: () => api.get('/devices'),
  
  // Funciones de compatibilidad (mantenidas para el código existente)
  getClients: () => api.get('/devices/clients'),
  registerClient: (name, ipAddress) => api.post('/devices/clients', { name, ipAddress }),
  getClientDevices: (clientId) => api.get(`/devices/clients/${clientId}/devices`),
  updateDevices: (clientId, devices) => api.put(`/devices/clients/${clientId}/devices`, { devices }),
  updateClientStatus: (clientId, status) => api.put(`/devices/clients/${clientId}/status`, { status }),
};

// Funciones de comandos
export const commands = {
  getHistory: (limit = 50, offset = 0) => api.get('/commands', { params: { limit, offset } }),
  send: (deviceId, commandType, commandData) => 
    api.post('/commands/send', { deviceId, commandType, commandData }),
  updateResult: (commandId, status, result) => 
    api.put(`/commands/${commandId}/result`, { status, result }),
  getTemplates: () => api.get('/commands/spotify-templates'),
};

export default api;