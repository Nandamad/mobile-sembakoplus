import axios from "axios";

const USER_AUTH_TOKEN_KEY = "sembakoplus.user.auth.token";
const DRIVER_AUTH_TOKEN_KEY = "sembakoplus.driver.auth.token";
const LEGACY_AUTH_TOKEN_KEY = "sembakoplus.auth.token";

if (typeof localStorage !== "undefined") {
  const legacyToken = localStorage.getItem(LEGACY_AUTH_TOKEN_KEY);
  if (legacyToken && !localStorage.getItem(USER_AUTH_TOKEN_KEY)) {
    localStorage.setItem(USER_AUTH_TOKEN_KEY, legacyToken);
  }
  localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY);
}

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured) return configured;

  const host = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";
  return `http://${host}:8000/api/v1`;
}

function createApiClient(tokenKey) {
  const client = axios.create({
    baseURL: resolveApiBaseUrl(),
    headers: { Accept: "application/json" },
  });

  client.interceptors.request.use((config) => {
    const token = localStorage.getItem(tokenKey);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem(tokenKey);
        if (window.location.pathname !== "/masuk") {
          const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
          window.location.href = `/masuk?redirect=${encodeURIComponent(currentPath)}`;
        }
      }
      return Promise.reject(error);
    },
  );

  return client;
}

const api = createApiClient(USER_AUTH_TOKEN_KEY);
export const driverApi = createApiClient(DRIVER_AUTH_TOKEN_KEY);

export function saveAuthToken(token) {
  if (token) localStorage.setItem(USER_AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(USER_AUTH_TOKEN_KEY);
}

export function hasAuthToken() {
  return Boolean(localStorage.getItem(USER_AUTH_TOKEN_KEY));
}

export function saveDriverAuthToken(token) {
  if (token) localStorage.setItem(DRIVER_AUTH_TOKEN_KEY, token);
}

export function clearDriverAuthToken() {
  localStorage.removeItem(DRIVER_AUTH_TOKEN_KEY);
}

export function hasDriverAuthToken() {
  return Boolean(localStorage.getItem(DRIVER_AUTH_TOKEN_KEY));
}

export default api;
