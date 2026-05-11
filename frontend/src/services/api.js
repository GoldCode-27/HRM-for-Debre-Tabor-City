const API_BASE = '/api';

export const api = { 
  async get(endpoint) {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!res.ok) throw new Error(await res.text() || 'API Error');
    return res.json();
  },

  async post(endpoint, data) {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const text = await res.text();
      let message = 'API Error';
      try {
        const json = JSON.parse(text);
        message = json.message || message;
      } catch (e) {
        message = text || message;
      }
      throw new Error(message);
    }
    return res.json();
  },

  async patch(endpoint, data) {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(await res.text() || 'API Error');
    return res.json();
  },

  async delete(endpoint) {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    if (!res.ok) throw new Error(await res.text() || 'API Error');
    return res.json();
  }
};

export const authApi = {
  async login(credentials) {
    const res = await api.post('/auth/login', credentials);
    if (res.token) {
      localStorage.setItem('token', res.token);
    }
    return res;
  },

  async register(data) {
    const res = await api.post('/auth/register', data);
    if (res.token) {
      localStorage.setItem('token', res.token);
    }
    return res;
  },

  async me() {
    return api.get('/auth/me');
  },

  async forgotPassword(email) {
    return api.post('/auth/forgot-password', { email });
  },

  async resetPassword(token, password) {
    return api.post('/auth/reset-password', { token, password });
  },

  logout() {
    localStorage.removeItem('token');
  }
};
