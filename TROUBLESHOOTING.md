# Troubleshooting Guide: Comment, Share, and Like Issues

## Common Issues and Solutions

### 1. Environment Variables Missing
**Problem**: Supabase connection fails because environment variables are not set.

**Solution**: 
- Create a `.env` file in the root directory
- Add your Supabase credentials:
```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Authentication Issues
**Problem**: User is not properly authenticated, causing like/comment actions to fail.

**Symptoms**:
- Like button doesn't respond
- Comment form shows "Sign in to comment"
- Share button works but other actions don't

**Solutions**:
- Check browser console for authentication errors
- Ensure user is signed in (not in guest mode)
- Clear browser cache and try again

### 3. Database Connection Issues
**Problem**: Network connectivity or Supabase service issues.

**Symptoms**:
- All actions fail silently
- Console shows network errors
- Real-time updates don't work

**Solutions**:
- Check internet connection
- Verify Supabase project is active
- Check Supabase dashboard for service status

### 4. Real-time Subscription Issues
**Problem**: Like/comment counts don't update in real-time.

**Symptoms**:
- Actions work but counts don't update immediately
- Need to refresh page to see changes

**Solutions**:
- Check browser console for WebSocket errors
- Ensure real-time is enabled in Supabase
- Check network firewall settings

## Debugging Steps

1. **Open Browser Console** (F12)
2. **Check for Errors**:
   - Look for red error messages
   - Check for "Supabase" related errors
   - Look for network request failures

3. **Test Authentication**:
   - Try signing out and back in
   - Check if user profile loads correctly
   - Verify guest mode is disabled

4. **Test Database Connection**:
   - Check if stories load properly
   - Try creating a new story
   - Check if profile information displays

## Quick Fixes

### If likes don't work:
1. Sign out and sign back in
2. Clear browser cache
3. Check if you're in guest mode

### If comments don't work:
1. Ensure you're signed in (not guest mode)
2. Check if comment form appears
3. Try refreshing the page

### If share doesn't work:
1. Check browser permissions for clipboard
2. Try copying the URL manually
3. Check if browser supports clipboard API

### If landing page doesn't show:
1. **Click "Start Fresh"** - This clears your session and guest mode
2. **Clear browser data** - Remove cookies and localStorage
3. **Use incognito mode** - Test in a fresh browser session
4. **Check authentication state** - Use the diagnostic panel (bug icon)
5. **Development mode** - Use the 🏠 button in header to force landing page view

## Landing Page Issues

**Problem**: Users don't see the landing page when they first visit.

**Common Causes**:
1. **Existing session** - User is already signed in
2. **Guest mode active** - User was previously in guest mode
3. **Cached authentication** - Browser remembers previous login

**Solutions**:
1. **Start Fresh button** - Click this on the landing page to clear everything
2. **Clear browser data** - Remove all cookies and localStorage
3. **Incognito mode** - Test in a private browsing window
4. **Sign out completely** - Use the sign out button in the app

**For Developers**:
- Use the diagnostic panel to check authentication state
- Use the 🏠 button in development mode to force landing page view
- Check browser console for authentication errors

## Getting Help

If issues persist:
1. Check the browser console for specific error messages
2. Verify your Supabase project is properly configured
3. Ensure all environment variables are set correctly
4. Check if the database tables exist and have proper permissions 