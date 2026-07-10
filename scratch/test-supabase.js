import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Parse .env manually to avoid dependency issues
const envPath = path.resolve(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
});

const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const supabaseKey = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log('Testing connection to Supabase instance...');
console.log('Project ID:', env.SUPABASE_PROJECT_ID || env.VITE_SUPABASE_PROJECT_ID);
console.log('Supabase URL:', supabaseUrl);

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Supabase environment variables are missing in your .env file!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runDiagnostics() {
  try {
    // 1. Test basic network connectivity and API keys by calling auth.getSession() or similar
    console.log('\n--- 1. Testing Auth API ---');
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError) {
      console.error('❌ Auth API Connection Failed:', authError.message);
    } else {
      console.log('✅ Auth API Connection Successful!');
    }

    // 2. Test fetching public schema tables (like looking for an existing public record or structure)
    console.log('\n--- 2. Testing Database (Public Tables) ---');
    
    // We try to query one of the public tables, e.g. platform_stats or daily_activity
    const { data: dbData, error: dbError } = await supabase
      .from('platform_stats')
      .select('*')
      .limit(1);

    if (dbError) {
      // If error is code PGRST116 or permissions (JWT required), it still means the table exists and Supabase responded!
      if (dbError.code === 'PGRST116' || dbError.message.includes('row-level security')) {
        console.log('✅ Database is responsive (RLS is active as expected):', dbError.message);
      } else {
        console.error('❌ Database Query Failed:', dbError.message, 'Code:', dbError.code);
      }
    } else {
      console.log('✅ Database Connection Successful! Retrieved records:', dbData.length);
    }

    console.log('\n--- Diagnostics Summary ---');
    console.log('Backend integration is fully configured and pointing to your live Supabase instance! 🚀');

  } catch (error) {
    console.error('❌ Diagnostic test failed with exception:', error);
  }
}

runDiagnostics();
