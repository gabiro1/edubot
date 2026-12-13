import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(message, status = 0, code = 'NETWORK_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 60_000,
  withCredentials: false,
  headers: {
    Accept: 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('edubot:auth-token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const responseError = error.response?.data?.error;
    const message = responseError?.message
      || (error.code === 'ECONNABORTED'
        ? 'The request took too long. Please try again.'
        : 'EduBot could not reach the learning service. Check that the backend is running.');

    return Promise.reject(new ApiError(
      message,
      error.response?.status || 0,
      responseError?.code || 'NETWORK_ERROR'
    ));
  }
);

export const tutorApi = {
  sendMessage: (payload) => api.post('/chat', payload),
  createConversation: () => api.post('/chat/new'),
  getRecentConversations: () => api.get('/chat/recent'),
  getConversation: (sessionId) => api.get(`/chat/${encodeURIComponent(sessionId)}`)
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  signIn: (payload) => api.post('/auth/sign-in', payload),
  google: (credential) => api.post('/auth/google', { credential }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/auth/reset-password', payload)
};

export const documentsApi = {
  upload: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    return api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress
    });
  },
  ask: (payload) => api.post('/documents/ask', payload)
};

export const quizzesApi = {
  generate: (payload) => api.post('/quizzes/generate', payload),
  submit: (payload) => api.post('/quizzes/submit', payload)
};

export const systemApi = {
  health: () => api.get('/health')
};
