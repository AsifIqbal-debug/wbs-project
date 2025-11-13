import axios from 'axios';

const buildBaseUrl = () => {
  const envBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!envBase) {
    return '/api';
  }
  const withoutTrailingSlash = envBase.replace(/\/+$/, '');
  if (withoutTrailingSlash.toLowerCase().endsWith('/api')) {
    return withoutTrailingSlash;
  }
  return `${withoutTrailingSlash}/api`;
};

const baseURL = buildBaseUrl();

const api = axios.create({ baseURL });

export default api;
