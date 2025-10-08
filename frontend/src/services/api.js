import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 60000, // 60 seconds for training operations
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  config => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  error => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  response => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  error => {
    console.error('API Response Error:', error.response?.data || error.message);

    // Handle common errors
    if (error.response?.status === 404) {
      throw new Error('Resource not found');
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    }

    throw error;
  }
);

// API service methods
export const emotionApi = {
  // Prediction endpoints
  async predictEmotion(text, modelName = 'default') {
    try {
      const response = await api.post('/api/predict', {
        text: text.trim(),
        model_name: modelName,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Prediction failed: ${error.message}`);
    }
  },

  async explainPrediction(text, modelName = 'default', method = 'shap') {
    try {
      const response = await api.post('/api/explain', {
        text: text.trim(),
        model_name: modelName,
        method: method,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Explanation failed: ${error.message}`);
    }
  },

  // Reaction endpoints
  async suggestReactions(emotions, text = '') {
    try {
      const response = await api.post('/api/suggest-reactions', {
        emotions,
        text: text.trim(),
      });
      return response.data;
    } catch (error) {
      throw new Error(`Reaction suggestion failed: ${error.message}`);
    }
  },

  // Training endpoints
  async startTraining(config) {
    try {
      const response = await api.post('/api/train', {
        model_name: config.modelName,
        model_type: config.modelType || 'bert-base-uncased',
        device: config.device || 'cpu',
        epochs: config.epochs || 3,
        batch_size: config.batchSize || 16,
        learning_rate: config.learningRate || 2e-5,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Training failed to start: ${error.message}`);
    }
  },

  async getTrainingProgress() {
    try {
      const response = await api.get('/api/training-progress');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get training progress: ${error.message}`);
    }
  },

  async stopTraining() {
    try {
      const response = await api.post('/api/stop-training');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to stop training: ${error.message}`);
    }
  },

  // Model management endpoints
  async getModelStatus() {
    try {
      const response = await api.get('/api/model-status');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get model status: ${error.message}`);
    }
  },

  async listModels() {
    try {
      const response = await api.get('/api/models');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to list models: ${error.message}`);
    }
  },

  async loadModel(modelName) {
    try {
      const response = await api.post('/api/load-model', {
        model_name: modelName,
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to load model: ${error.message}`);
    }
  },

  // System endpoints
  async getAvailableDevices() {
    try {
      const response = await api.get('/api/devices');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get devices: ${error.message}`);
    }
  },

  async getEmotions() {
    try {
      const response = await api.get('/api/emotions');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get emotions: ${error.message}`);
    }
  },

  async getReactionGuidelines() {
    try {
      const response = await api.get('/api/reaction-guidelines');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get reaction guidelines: ${error.message}`);
    }
  },

  async healthCheck() {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      throw new Error(`Health check failed: ${error.message}`);
    }
  },
};

// Utility functions
export const formatError = error => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  return error.message || 'An unexpected error occurred';
};

export const isApiError = error => {
  return error.response && error.response.status >= 400;
};

export default api;
