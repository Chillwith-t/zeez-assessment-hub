import { supabase } from './supabase';

async function storageKey(type) {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user?.id) throw new Error('Please sign in again.');
  return `zeez-admin-removed:${data.session.user.id}:${type}`;
}

export async function getRemovedAdminIds(type) {
  const key = await storageKey(type);
  const saved = JSON.parse(window.localStorage.getItem(key) || '[]');
  return new Set(Array.isArray(saved) ? saved : []);
}

export async function removeAdminViewRecord(type, id) {
  const key = await storageKey(type);
  const ids = await getRemovedAdminIds(type);
  ids.add(id);
  window.localStorage.setItem(key, JSON.stringify([...ids]));
  return ids.size;
}

export async function restoreAdminView(type) {
  window.localStorage.removeItem(await storageKey(type));
}
