import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  },
  global: {
    headers: {
      'X-Client-Info': 'techmaze-web'
    }
  },
  db: {
    schema: 'public'
  },
  // Add proper error handling for fetch operations
  fetch: (url, options) => {
    return fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        ...options?.headers,
        'Accept': 'application/json',
      }
    }).then(async (response) => {
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'An error occurred while fetching data');
      }
      return response;
    }).catch((error) => {
      console.error('Supabase fetch error:', error);
      const message = error?.message ?? '';
      if (message === 'Failed to fetch' || message.includes('NetworkError') || message.includes('Load failed')) {
        throw new Error(
          'Cannot reach Supabase. Check that VITE_SUPABASE_URL in .env is correct (e.g. https://xxxx.supabase.co), your Supabase project is not paused, and your network allows the connection.'
        );
      }
      throw error;
    });
  }
});

// Verify connection in background; don't block or crash the app
verifyConnection().catch(() => {});

async function verifyConnection() {
  try {
    const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
    if (error) throw error;
    console.log('Supabase connection established successfully');
  } catch (error) {
    console.warn('Supabase connection failed (you can still use the app without an account):', error);
  }
}

export const isSupabaseConfigured = true;