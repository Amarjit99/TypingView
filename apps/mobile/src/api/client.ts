import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://typequest-api.herokuapp.com/api';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await AsyncStorage.getItem('tq_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const headers = await this.getAuthHeaders();
    const config: RequestInit = {
      method: options.method || 'GET',
      headers: { ...headers, ...options.headers },
    };
    if (options.body) {
      config.body = JSON.stringify(options.body);
    }
    const response = await fetch(`${this.baseUrl}${endpoint}`, config);
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `Request failed with status ${response.status}`);
    }
    return response.json();
  }

  get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body });
  }

  put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  async login(username: string, password: string): Promise<{ token: string; user: unknown }> {
    const result = await this.post<{ token: string; user: unknown }>('/auth/login', { username, password });
    await AsyncStorage.setItem('tq_token', result.token);
    return result;
  }

  async register(username: string, email: string, password: string): Promise<{ token: string; user: unknown }> {
    const result = await this.post<{ token: string; user: unknown }>('/auth/register', { username, email, password });
    await AsyncStorage.setItem('tq_token', result.token);
    return result;
  }

  async logout(): Promise<void> {
    await AsyncStorage.removeItem('tq_token');
    await AsyncStorage.removeItem('tq_user');
  }

  async getProfile(): Promise<unknown> {
    return this.get('/profile');
  }

  async getStats(): Promise<unknown> {
    return this.get('/stats');
  }

  async getLeaderboard(): Promise<unknown> {
    return this.get('/leaderboard');
  }

  async getActiveRooms(): Promise<unknown> {
    return this.get('/arena/rooms');
  }

  async joinRoom(roomId: string): Promise<unknown> {
    return this.post(`/arena/rooms/${roomId}/join`);
  }

  async submitRaceResult(roomId: string, data: { wpm: number; accuracy: number; time: number }): Promise<unknown> {
    return this.post(`/arena/rooms/${roomId}/finish`, data);
  }

  async getDailyChallenge(): Promise<unknown> {
    return this.get('/challenges/daily');
  }

  async getAchievements(): Promise<unknown> {
    return this.get('/achievements');
  }

  async getPracticeTexts(): Promise<unknown> {
    return this.get('/practice/texts');
  }
}

export const api = new ApiClient(BASE_URL);
