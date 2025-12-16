import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const api = {
  // Clothing
  uploadClothing: async (formData) => {
    const response = await axios.post(`${API_URL}/clothing/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  getClothingItems: async () => {
    const response = await axios.get(`${API_URL}/clothing`);
    return response.data;
  },

  updateClothingItem: async (itemId, updates) => {
    const response = await axios.put(`${API_URL}/clothing/${itemId}`, updates);
    return response.data;
  },

  deleteClothingItem: async (itemId) => {
    const response = await axios.delete(`${API_URL}/clothing/${itemId}`);
    return response.data;
  },

  // Outfits
  createOutfit: async (outfitData) => {
    const response = await axios.post(`${API_URL}/outfits`, outfitData);
    return response.data;
  },

  getOutfits: async () => {
    const response = await axios.get(`${API_URL}/outfits`);
    return response.data;
  },

  getOutfit: async (outfitId) => {
    const response = await axios.get(`${API_URL}/outfits/${outfitId}`);
    return response.data;
  },

  updateOutfit: async (outfitId, updates) => {
    const response = await axios.put(`${API_URL}/outfits/${outfitId}`, updates);
    return response.data;
  },

  deleteOutfit: async (outfitId) => {
    const response = await axios.delete(`${API_URL}/outfits/${outfitId}`);
    return response.data;
  },

  // Wear History
  createWearLog: async (logData) => {
    const response = await axios.post(`${API_URL}/wear-history`, logData);
    return response.data;
  },

  getWearHistory: async () => {
    const response = await axios.get(`${API_URL}/wear-history`);
    return response.data;
  },

  updateWearLog: async (logId, updates) => {
    const response = await axios.put(`${API_URL}/wear-history/${logId}`, updates);
    return response.data;
  },

  deleteWearLog: async (logId) => {
    const response = await axios.delete(`${API_URL}/wear-history/${logId}`);
    return response.data;
  },

  // Notifications
  getNotifications: async () => {
    const response = await axios.get(`${API_URL}/notifications`);
    return response.data;
  },

  getNotificationCount: async () => {
    const response = await axios.get(`${API_URL}/notifications/count`);
    return response.data;
  },

  markNotificationRead: async (notifId) => {
    const response = await axios.put(`${API_URL}/notifications/${notifId}/read`);
    return response.data;
  },

  markAllNotificationsRead: async () => {
    const response = await axios.put(`${API_URL}/notifications/mark-all-read`);
    return response.data;
  },

  generateNotifications: async () => {
    const response = await axios.post(`${API_URL}/notifications/generate`);
    return response.data;
  },

  generateSmartNotifications: async () => {
    const response = await axios.post(`${API_URL}/notifications/generate-smart`);
    return response.data;
  },

  // Create notifications for recommendations (includes most-worn and repetition alerts)
  createRecommendationNotifications: async () => {
    const response = await axios.post(`${API_URL}/notifications/recommendations`);
    return response.data;
  },

  // Dashboard
  getDashboardStats: async () => {
    const response = await axios.get(`${API_URL}/dashboard/stats`);
    return response.data;
  },

  // Recommendations
  getDailyRecommendations: async () => {
    const response = await axios.get(`${API_URL}/recommendations/daily`);
    return response.data;
  },

  // Library
  getLibraryItems: async (gender = null, category = null) => {
    const params = {};
    if (gender) params.gender = gender;
    if (category) params.category = category;
    const response = await axios.get(`${API_URL}/library/items`, { params });
    return response.data;
  },

  addLibraryItemToCloset: async (libraryItemId) => {
    const response = await axios.post(`${API_URL}/library/add-to-closet/${libraryItemId}`);
    return response.data;
  },

  uploadToLibrary: async (formData) => {
    const response = await axios.post(`${API_URL}/library/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  // Profile
  updateProfile: async (updates) => {
    const response = await axios.put(`${API_URL}/auth/profile`, updates);
    return response.data;
  }
};

export default api;
