import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fssdeofdvkvubndvdlnm.supabase.co';
const supabaseKey = 'sb_publishable_L1F10mdD8GRGpfqPZ_RQVA_SxYlF186';

console.log('Testing Supabase connection...');
console.log('URL:', supabaseUrl);

const supabase = createClient(supabaseUrl, supabaseKey);

// Test connection by checking if we can reach Supabase
async function testConnection() {
  try {
    console.log('\n1. Testing basic connection...');
    const { data, error } = await supabase.from('users').select('count').limit(1);
    
    if (error) {
      console.log('❌ Connection error:', error.message);
      console.log('Error details:', error);
      return false;
    }
    
    console.log('✅ Successfully connected to Supabase!');
    console.log('Database is reachable and responding');
    
    // Test auth
    console.log('\n2. Testing auth service...');
    const { data: sessionData, error: authError } = await supabase.auth.getSession();
    if (authError) {
      console.log('⚠️  Auth check warning:', authError.message);
    } else {
      console.log('✅ Auth service is working');
      console.log('Current session:', sessionData.session ? 'Active' : 'No active session');
    }
    
    return true;
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    return false;
  }
}

testConnection().then(() => {
  console.log('\n--- Connection test complete ---');
  process.exit(0);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
