import axios from 'axios';
import { getSessionId } from '../utils/session';

const API_URL = 'http://localhost:5000/api';

export const getSavedPlaces = async () => {
  const response = await axios.get(`${API_URL}/places`);
  return response.data;
};

export const savePlace = async (place) => {
  const response = await axios.post(`${API_URL}/places`, place);
  return response.data;
};

export const deletePlace = async (id) => {
  const response = await axios.delete(`${API_URL}/places/${id}`);
  return response.data;
};

export const searchOSM = async (query, userLat = null, userLon = null, strictBound = false) => {
  // Use backend geocode proxy for speed and protection
  const response = await axios.post(`${API_URL}/geocode`, {
    query,
    userLat,
    userLon,
    strictBound
  });
  return response.data;
};

export const getOSMDetails = async (osm_id, osm_type) => {
  const typeLetter = osm_type.charAt(0).toUpperCase(); // 'N', 'W', or 'R'
  const url = `https://nominatim.openstreetmap.org/details?osmtype=${typeLetter}&osmid=${osm_id}&format=json&addressdetails=1`;
  const response = await axios.get(url);
  return response.data;
};

// Memory Map API Endpoints
export const getMemories = async () => {
  const response = await axios.get(`${API_URL}/memories?sessionId=${getSessionId()}`);
  return response.data;
};

export const addMemory = async (data) => {
  const response = await axios.post(`${API_URL}/memories`, { ...data, sessionId: getSessionId() });
  return response.data;
};

export const updateMemory = async (id, data) => {
  const response = await axios.put(`${API_URL}/memories/${id}`, data);
  return response.data;
};

export const deleteMemory = async (id) => {
  const response = await axios.delete(`${API_URL}/memories/${id}`);
  return response.data;
};

// Mood API
export const getMoodRecommendations = async (mood, lat, lng, radius = 3000) => {
  const response = await axios.post(`${API_URL}/mood/recommendations`, { mood, lat, lng, radius });
  return response.data;
};

// Community Feed (Check-Ins) API
export const getCheckIns = async (lat, lng, radius = 10000) => {
  const response = await axios.get(`${API_URL}/checkins`, {
    params: { lat, lng, radius, sessionId: getSessionId() }
  });
  return response.data;
};

export const addCheckIn = async (data) => {
  const response = await axios.post(`${API_URL}/checkins`, {
    ...data,
    sessionId: getSessionId()
  });
  return response.data;
};

export const toggleLike = async (checkInId) => {
  const response = await axios.post(`${API_URL}/checkins/${checkInId}/like`, {
    sessionId: getSessionId()
  });
  return response.data;
};

export const deleteCheckIn = async (checkInId) => {
  const response = await axios.delete(`${API_URL}/checkins/${checkInId}`, {
    data: { sessionId: getSessionId() }
  });
  return response.data;
};
