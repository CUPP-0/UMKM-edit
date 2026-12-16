import axios from 'axios';
import { toPlace } from './businessForm.js';

export function authConfig() {
  const token = localStorage.getItem('pl_token');
  return { headers: token ? { Authorization: `Bearer ${token}` } : {} };
}

export async function fetchFavorites(signal) {
  const { data } = await axios.get('/api/favorites', { ...authConfig(), signal });
  return data.map(row => toPlace({ ...row, source: 'api' }));
}

export async function saveFavorite(id, saved) {
  const url = `/api/favorites/${id}`;
  if (saved) await axios.put(url, null, authConfig());
  else await axios.delete(url, authConfig());
}

export function recordBusinessActivity(id, kind) {
  axios.post(`/api/businesses/${id}/metrics`, { kind }).catch(() => {});
}

export async function fetchAdminBusinesses(signal) {
  const { data } = await axios.get('/api/admin/businesses', { ...authConfig(), signal });
  return data;
}

export async function reviewBusiness(id, status, reason) {
  const { data } = await axios.patch(`/api/admin/businesses/${id}/status`, { status, reason }, authConfig());
  return data;
}

export async function setBusinessVisibility(id, suspended) {
  const { data } = await axios.patch(`/api/admin/businesses/${id}/visibility`, { suspended }, authConfig());
  return data;
}

export async function recordConsumerVisit(id) {
  await axios.post(`/api/businesses/${id}/visit`, null, authConfig());
}

export async function fetchConsumerHistory(signal) {
  const { data } = await axios.get('/api/consumer/history', { ...authConfig(), signal });
  return data;
}

export async function fetchConsumerReviews(signal) {
  const { data } = await axios.get('/api/consumer/reviews', { ...authConfig(), signal });
  return data;
}

export async function fetchConsumerNotifications(signal) {
  const { data } = await axios.get('/api/consumer/notifications', { ...authConfig(), signal });
  return data;
}
