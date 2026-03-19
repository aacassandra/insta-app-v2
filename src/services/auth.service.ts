import api from '../api/axios';
import { AuthResponse } from '../types';

class AuthService {
  async login(credentials: any): Promise<AuthResponse> {
    const response = await api.post('/login', credentials);
    return response.data;
  }

  async register(data: any): Promise<AuthResponse> {
    const response = await api.post('/register', data);
    return response.data;
  }
}

export default new AuthService();
