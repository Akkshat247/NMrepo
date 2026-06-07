import axios from 'axios';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Resolve the backend base URL.
 *
 * The tricky part with Expo is that "localhost" means the phone itself, not
 * your dev machine. We derive the dev machine's LAN IP from the Expo host so
 * a physical device / emulator can reach the API with zero config in most
 * setups. You can always override it with EXPO_PUBLIC_API_URL.
 */
function resolveBaseUrl() {
  // 1. Explicit override always wins.
  const explicit = process.env.EXPO_PUBLIC_API_URL;
  if (explicit) return explicit.replace(/\/$/, '');

  const PORT = 4000;

  // 2. Try to infer the dev machine IP from Expo's host config.
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${PORT}`;
    }
  }

  // 3. Sensible per-platform fallbacks.
  if (Platform.OS === 'android') return `http://10.0.2.2:${PORT}`; // Android emulator
  return `http://localhost:${PORT}`; // iOS sim / web
}

export const BASE_URL = resolveBaseUrl();
const TOKEN_KEY = 'qn.token';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 15000,
});

// Attach the stored JWT to every request.
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize errors into readable messages for the UI.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.error ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Is the backend running?'
        : null) ||
      (!error.response
        ? `Can't reach the server at ${BASE_URL}. Check that the backend is running and reachable.`
        : 'Something went wrong. Please try again.');
    return Promise.reject(new Error(message));
  }
);

// ─── Token helpers ──────────────────────────────────────────
export const tokenStore = {
  get: () => AsyncStorage.getItem(TOKEN_KEY),
  set: (token) => AsyncStorage.setItem(TOKEN_KEY, token),
  clear: () => AsyncStorage.removeItem(TOKEN_KEY),
};

// ─── API surface ────────────────────────────────────────────
export const AuthAPI = {
  signup: (payload) => api.post('/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const NotesAPI = {
  list: () => api.get('/notes').then((r) => r.data.notes),
  get: (id) => api.get(`/notes/${id}`).then((r) => r.data.note),
  create: (payload = {}) => api.post('/notes', payload).then((r) => r.data.note),
  update: (id, payload) => api.put(`/notes/${id}`, payload).then((r) => r.data.note),
  setPin: (id, pinned) => api.patch(`/notes/${id}/pin`, { pinned }).then((r) => r.data.note),
  setTag: (id, tagId) => api.patch(`/notes/${id}/tag`, { tagId }).then((r) => r.data.note),
  remove: (id) => api.delete(`/notes/${id}`).then((r) => r.data),
};

export const TagsAPI = {
  list: () => api.get('/tags').then((r) => r.data.tags),
  create: (payload) => api.post('/tags', payload).then((r) => r.data.tag),
  update: (id, payload) => api.put(`/tags/${id}`, payload).then((r) => r.data.tag),
  remove: (id) => api.delete(`/tags/${id}`).then((r) => r.data),
};

export default api;
