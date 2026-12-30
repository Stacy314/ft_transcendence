import { api } from './api';

export async function updateProfile(user) {
  const { data } = await api.patch('/profile', { user });
  return data.user;
}
