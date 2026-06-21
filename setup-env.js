#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🔧 Self Script Environment Setup');
console.log('================================\n');

console.log('This script will help you set up your environment variables for Supabase.\n');

console.log('To get your Supabase credentials:');
console.log('1. Go to https://supabase.com and sign in');
console.log('2. Create a new project or select an existing one');
console.log('3. Go to Settings > API');
console.log('4. Copy the "Project URL" and "anon public" key\n');

rl.question('Enter your Supabase Project URL: ', (supabaseUrl) => {
  rl.question('Enter your Supabase Anon Key: ', (supabaseKey) => {
    const envContent = `# Supabase Configuration
VITE_SUPABASE_URL=${supabaseUrl}
VITE_SUPABASE_ANON_KEY=${supabaseKey}

# Development settings
NODE_ENV=development
`;

    const envPath = path.join(process.cwd(), '.env');
    
    try {
      fs.writeFileSync(envPath, envContent);
      console.log('\n✅ Environment variables saved to .env file!');
      console.log('\nNext steps:');
      console.log('1. Restart your development server');
      console.log('2. Try the diagnostic panel (bug icon in header) to verify setup');
      console.log('3. Test the like, comment, and share functionality');
    } catch (error) {
      console.error('\n❌ Error saving .env file:', error.message);
    }
    
    rl.close();
  });
}); 