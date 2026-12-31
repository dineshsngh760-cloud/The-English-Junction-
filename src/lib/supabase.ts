import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { EnquiryFormValues, SiteData } from '../types/site';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export const isSupabaseClientConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabaseClient: SupabaseClient | null = isSupabaseClientConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

export async function fetchSiteSnapshotFromSupabase(): Promise<SiteData | null> {
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient
      .from('site_snapshot')
      .select('data')
      .eq('id', 'main')
      .maybeSingle();
    if (error || !data?.data) return null;
    const payload = data.data as SiteData;
    return payload?.settings ? payload : null;
  } catch {
    return null;
  }
}

export async function insertEnquiryDirectToSupabase(
  values: Pick<EnquiryFormValues, 'fullName' | 'mobile' | 'course' | 'preferredBatch' | 'contactPreference' | 'message'>
): Promise<boolean> {
  if (!supabaseClient) return false;
  try {
    const { error } = await supabaseClient.from('enquiries').insert({
      full_name: values.fullName.trim(),
      mobile: values.mobile.trim(),
      course: values.course.trim(),
      preferred_batch: values.preferredBatch.trim(),
      contact_preference: values.contactPreference,
      message: values.message.trim(),
      status: 'new',
      source: 'website',
    });
    return !error;
  } catch {
    return false;
  }
}
