import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password, remember_me = false) => {
    const response = await axios.post(`${API_URL}/auth/login`, {
      email,
      password,
      remember_me
    });
    // Support multiple possible token/property names from backend
    const token = response.data?.access_token || response.data?.accessToken || response.data?.token || response.data?.access_token;
    const userData = response.data?.user || response.data?.userData || response.data?.user_info || null;

    if (!token) {
      throw new Error('Authentication token not returned by server');
    }

    localStorage.setItem('token', token);
    setToken(token);
    if (userData) setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return userData;
  };

  const register = async (full_name, email, password, sex, preferred_styles = [], preferred_occasions = [], favorite_colors = []) => {
    const response = await axios.post(`${API_URL}/auth/register`, {
      full_name,
      email,
      password,
      sex,
      preferred_styles,
      preferred_occasions,
      favorite_colors
    });

    const token = response.data?.access_token || response.data?.accessToken || response.data?.token;
    const userData = response.data?.user || response.data?.userData || null;

    if (!token) {
      // If register succeeded but server did not return a token, throw to notify caller
      throw new Error('Registration succeeded but no authentication token was returned');
    }

    localStorage.setItem('token', token);
    setToken(token);
    if (userData) setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
