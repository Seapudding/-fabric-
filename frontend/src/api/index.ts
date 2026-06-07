import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

// Auth
export const login = (username: string, password: string) =>
  api.post('/auth/login', { username, password });

// Devices
export const bindDevice = (machineHash: string, deviceName?: string) =>
  api.post('/devices/bind', { machineHash, deviceName });

export const verifyDevice = (machineHash: string, nonce: string, signature: string) =>
  api.post('/devices/verify', { machineHash, nonce, signature });

export const getDeviceStatus = () => api.get('/devices/status');

// Ratings
export const getRatingTicket = (roundId: string, machineHash: string) =>
  api.post(`/ratings/${roundId}/ticket`, { machineHash });

export const submitRating = (roundId: string, ratingTicket: string, score: number, comment: string, machineHash: string) =>
  api.post(`/ratings/${roundId}/submit`, { ratingTicket, score, comment, machineHash });

export const getRatingStats = (roundId: string) =>
  api.get(`/ratings/${roundId}/stats`);

export const listRounds = () => api.get('/ratings/rounds');
export const getRound = (roundId: string) => api.get(`/ratings/rounds/${roundId}`);

// Admin
export const createRound = (data: any) => api.post('/ratings/rounds', data);
export const openRound = (roundId: string) => api.post(`/ratings/rounds/${roundId}/open`);
export const closeRound = (roundId: string) => api.post(`/ratings/rounds/${roundId}/close`);

// Nodes
export const registerNode = (machineHash: string, nodePublicKey: string, mode?: string) =>
  api.post('/nodes/register', { machineHash, nodePublicKey, mode });

export const listNodes = () => api.get('/nodes');

export default api;
