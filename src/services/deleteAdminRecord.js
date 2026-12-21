import { supabase } from './supabase';

export async function deleteAdminRecord(type, id) {
  const { data, error } = await supabase.functions.invoke('admin-delete-record', {
    body: { type, id }
  });
  if (error) {
    let message = error.message;
    try {
      const response = await error.context?.clone().json();
      message = response?.error || message;
    } catch {
      // Keep the original error when the response is not JSON.
    }
    throw new Error(message || 'Could not delete the record.');
  }
  if (!data?.success) throw new Error(data?.error || 'Could not delete the record.');
}
