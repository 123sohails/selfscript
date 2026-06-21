# Environment Setup Instructions

## Setting up Supabase Environment Variables

To fix the comment and like functionality, you need to set up your Supabase environment variables.

### Step 1: Get Your Supabase Credentials

1. Go to [https://supabase.com](https://supabase.com) and sign in
2. Create a new project or select an existing one
3. Go to **Settings > API** in your project dashboard
4. Copy the **Project URL** and **anon public** key

### Step 2: Create Environment File

Create a `.env` file in the root directory of your project with the following content:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Development settings
NODE_ENV=development
```

Replace the placeholder values with your actual Supabase credentials.

### Step 3: Restart Development Server

After creating the `.env` file, restart your development server:

```bash
npm run dev
```

### Step 4: Test Functionality

1. Open the browser console (F12) to see debug logs
2. Try liking and commenting on stories
3. Check the diagnostic panel (bug icon in header) for any issues

### Troubleshooting

If you're still having issues:

1. **Check Console Logs**: Open browser console (F12) and look for error messages
2. **Verify Environment Variables**: The app should log whether environment variables are loaded
3. **Test Network**: Use the diagnostic panel to test connectivity
4. **Check Authentication**: Make sure you're signed in (not in guest mode)

### Common Issues

- **"User not authenticated"**: Sign in to your account
- **"Supabase environment variables missing"**: Check your `.env` file
- **Network errors**: Check your internet connection and Supabase project status 