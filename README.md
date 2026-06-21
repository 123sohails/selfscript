# Self Script - Social Storytelling Platform

A modern social media platform for sharing personal stories and connecting with others through authentic storytelling.

## Features

- 📝 **Share Stories**: Create and share personal stories with emotion tags
- ❤️ **Like & Comment**: Engage with stories through likes and comments
- 🔗 **Share**: Share stories with others via links
- 👥 **User Profiles**: Customize your profile and follow others
- 🌙 **Dark Mode**: Toggle between light and dark themes
- 🔍 **Search & Filter**: Find stories by content and emotions
- 📱 **Responsive Design**: Works on desktop and mobile devices
- 🏠 **Smart Routing**: First-time visitors land on a beautiful landing page

## User Flow

### First-Time Visitors
1. **Landing Page** (`/`) - Beautiful welcome page with app introduction
2. **Sign Up/Sign In** - Users can create an account or sign in
3. **Main App** (`/app`) - Full application with stories, likes, and comments

### Authenticated Users
- **Direct Access** - Go straight to the main app (`/app`)
- **Shared Links** - Story links redirect to the app after authentication
- **Seamless Experience** - No interruption in user flow

### Guest Users
- **Limited Access** - Can browse stories but need to sign in for full features
- **Easy Upgrade** - Simple sign-in process to unlock all features

## Quick Start

### 1. Setup Environment Variables

The most common issue with like, comment, and share functionality is missing environment variables. Run the setup script:

```bash
npm run setup
```

This will guide you through setting up your Supabase credentials.

### 2. Manual Setup

If you prefer to set up manually, create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start Development Server

```bash
npm run dev
```

## Troubleshooting

### Common Issues

#### 1. Like/Comment/Share Not Working

**Symptoms:**
- Like button doesn't respond
- Comment form shows "Sign in to comment"
- Share button doesn't copy links

**Solutions:**
1. **Check Environment Variables**: Ensure your `.env` file is properly configured
2. **Verify Authentication**: Make sure you're signed in (not in guest mode)
3. **Use Diagnostic Panel**: Click the bug icon (🐛) in the header to run diagnostics
4. **Check Browser Console**: Press F12 and look for error messages

#### 2. Authentication Issues

**Symptoms:**
- Can't sign in
- User profile not loading
- Guest mode limitations

**Solutions:**
1. Clear browser cache and cookies
2. Check if Supabase project is active
3. Verify email confirmation (if required)
4. Try signing out and back in

#### 3. Database Connection Issues

**Symptoms:**
- Stories not loading
- All actions fail silently
- Network errors in console

**Solutions:**
1. Check internet connection
2. Verify Supabase project status
3. Check database tables exist
4. Verify Row Level Security policies

### Diagnostic Tools

The app includes a built-in diagnostic panel to help identify issues:

1. Click the bug icon (🐛) in the header
2. Review the diagnostic results
3. Follow the suggested fixes

### Getting Supabase Credentials

1. Go to [Supabase](https://supabase.com)
2. Sign in or create an account
3. Create a new project
4. Go to Settings > API
5. Copy the "Project URL" and "anon public" key

## Database Schema

The app uses the following Supabase tables:

- `profiles`: User profile information
- `stories`: User stories and content
- `likes`: Story likes
- `comments`: Story comments
- `follows`: User follow relationships

## Development

### Project Structure

```
src/
├── components/          # React components
├── contexts/           # React contexts (auth, theme, etc.)
├── lib/               # Utility libraries (Supabase config)
└── main.tsx          # App entry point
```

### Key Components

- `StoryCard.tsx`: Individual story display with like/comment/share
- `CommentSection.tsx`: Comment functionality
- `AuthContext.tsx`: Authentication management

### Environment Variables

Required environment variables:

- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key

## Deployment

### Vercel

1. Connect your GitHub repository
2. Add environment variables in Vercel dashboard
3. Deploy automatically on push

### Netlify

1. Connect your repository
2. Add environment variables in Netlify dashboard
3. Set build command: `npm run build`
4. Set publish directory: `dist`

## Support

If you're still experiencing issues:

1. Check the [Troubleshooting Guide](TROUBLESHOOTING.md)
2. Check browser console for specific error messages
3. Verify your Supabase project configuration

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.