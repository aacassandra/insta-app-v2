import axios from 'axios';

// Official API Domain
const API_URL = 'https://insta-app.aacassandra.web.id/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

import { InternalAxiosRequestConfig } from 'axios';

// Interceptor to add auth token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Logic to get token from storage would go here
    // const token = await storage.get('auth_token');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  },
);

export default api;
