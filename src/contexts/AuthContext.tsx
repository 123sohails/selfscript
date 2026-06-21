import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase, retryRequest } from '../lib/supabase'

// Define a type for the user profile
interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  created_at: string;
  bio?: string;
}

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signUp: (email: string, password: string, username: string, fullName: string) => Promise<{ error: { message: string } | null }>
  signIn: (email: string, password: string) => Promise<{ error: { message: string } | null }>
  signOut: () => Promise<void>
  isGuest: boolean
  setGuestMode: (isGuest: boolean) => void
  clearGuestMode: () => void
  profile: UserProfile | null
  refreshProfile: () => Promise<void>
  forceAuthComplete: () => void
  refreshSession: () => Promise<void>
  profileError: boolean;
  retryFetchProfile: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const AUTH_TIMEOUT_DURATION = 20000; // 20 seconds

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(() => {
    try {
      return localStorage.getItem('guestMode') === 'true'
    } catch {
      return false
    }
  })
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileError, setProfileError] = useState(false);

  const createBasicProfile = useCallback(async (userId: string, email: string, username?: string) => {
    console.log(`Attempting to create a basic profile for new user: ${userId}`);
    const finalUsername = username || email.split('@')[0];
    try {
      const { data: existingProfile, error: existingError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', userId)
        .single();
  
      if (existingError && existingError.code !== 'PGRST116') {
        throw existingError;
      }
  
      if (!existingProfile) {
        const { data, error } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            username: finalUsername,
            full_name: 'New User',
            email: email,
            bio: '',
          })
          .select()
          .single();
  
        if (error) throw error;
  
        console.log('✅ Basic profile created successfully:', data);
        setProfile(data);
      } else {
        console.log('Profile already exists, skipping creation.');
      }
    } catch (error) {
      console.error('Error creating basic profile:', error);
    }
  }, []);

  const fetchProfile = useCallback(async (user: User, session: Session) => {
    setProfileError(false);
    try {
      console.log('AuthContext: Fetching profile for user with direct fetch and V3 diagnostics:', user.id);

      if (!session) {
        throw new Error("No active session to fetch profile.");
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const requestUrl = `${supabaseUrl}/rest/v1/profiles?id=eq.${user.id}&select=*`;
      console.log('DIAGNOSTIC: Attempting to fetch from URL:', requestUrl);

      try {
        const fetchPromise = fetch(requestUrl, {
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          }
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('DIAGNOSTIC: Profile fetch via direct API call timed out after 25 seconds.')), 25000)
        );

        const response = await Promise.race([fetchPromise, timeoutPromise]) as Response;

        console.log('AuthContext: Direct fetch response status:', response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('AuthContext: Direct fetch failed:', errorText);
          throw new Error(`Failed to fetch profile: ${response.statusText} - ${errorText}`);
        }
        
        const data = await response.json();
        
        const profileData = data?.[0];

        console.log('AuthContext: Supabase direct fetch completed.', { hasError: !profileData, hasData: !!profileData });

        if (profileData) {
          console.log('AuthContext: Profile fetched successfully:', profileData.username);
          setProfile(profileData);
        } else {
          console.log('AuthContext: No profile data returned from direct fetch, creating basic profile...');
          await createBasicProfile(user.id, user.email || '', user.user_metadata.username);
        }
      } catch (e) {
        console.error('DIAGNOSTIC: Error within the inner fetch/race block:', e);
        throw e;
      }
    } catch (error) {
      console.error('AuthContext: Critical error in fetchProfile function:', error);
      setProfile(null);
      setProfileError(true);
    }
  }, [createBasicProfile]);

  useEffect(() => {
    let mounted = true
    let retryCount = 0
    const maxRetries = 2

    const initializeAuth = async () => {
      try {
        console.log('AuthContext: Starting auth initialization...');
        
        if (!navigator.onLine) {
          console.warn('AuthContext: Network connectivity test failed - proceeding with offline mode.')
          if (mounted) {
            setLoading(false)
          }
          return
        }
        
        console.log('AuthContext: Network connectivity confirmed, attempting to get session.');
        
        // Direct Supabase call without retry wrapper for faster initialization
        const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          console.error('AuthContext: Session error:', sessionError);
          if (mounted) {
            setLoading(false)
          }
          return
        }

        if (mounted) {
          if (currentSession) {
            console.log('AuthContext: Session restored successfully.', { userId: currentSession.user?.id, email: currentSession.user?.email });
            
            // Set session and user first
            setSession(currentSession);
            setUser(currentSession.user);
            
            // Set loading to false immediately, don't wait for profile fetch
            setLoading(false);
            
            // Fetch profile in background (non-blocking)
            fetchProfile(currentSession.user, currentSession).catch(error => {
              console.error('AuthContext: Profile fetch failed in background:', error);
            });

          } else {
            console.log('AuthContext: No existing session found.')
            setLoading(false)
          }
        }
      } catch (error) {
        console.error('AuthContext: Auth initialization error:', error)
        if (mounted) {
          setLoading(false)
          console.log('Auth initialization completed with error - proceeding with null session')
        }
      }
    }

    initializeAuth()

    const checkAndRefreshSession = async () => {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (currentSession && user) {
        const expiresAt = currentSession.expires_at ? currentSession.expires_at * 1000 : 0;
        const threshold = 60 * 60 * 1000; // 1 hour before expiry
        if (expiresAt < Date.now() + threshold) {
          console.log('Session is nearing expiry, refreshing token...');
          await supabase.auth.refreshSession();
        }
      }
    };

    const sessionCheckInterval = setInterval(() => {
      if (mounted && user) {
        checkAndRefreshSession()
      }
    }, 60000) 

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return

      console.log('Auth state change:', event, newSession ? 'User present' : 'No user')
      setSession(newSession)
      setUser(newSession?.user ?? null)
      
      if (event === 'SIGNED_IN') {
        console.log('User signed in, clearing guest mode and fetching profile...');
        // Clear guest mode when user signs in
        clearGuestMode();
        if (newSession?.user && newSession) {
          fetchProfile(newSession.user, newSession);
        }
      }

      if (event === 'USER_UPDATED') {
        console.log('User data updated, refreshing profile...');
        if(newSession?.user && newSession) {
          fetchProfile(newSession.user, newSession);
        }
      }
    })

    return () => {
      mounted = false
      clearInterval(sessionCheckInterval)
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [fetchProfile])

  const retryFetchProfile = useCallback(() => {
    if (user && session) {
      console.log("Retrying profile fetch for user:", user.id);
      fetchProfile(user, session);
    } else {
      console.warn("Cannot retry profile fetch, no user or session is available.");
    }
  }, [user, session, fetchProfile]);

  const refreshProfile = async () => {
    if (user && session) {
      await fetchProfile(user, session)
    }
  };

  const signUp = async (email: string, password: string, username: string, fullName: string) => {
    setLoading(true);
    try {
      const { data: { user: newUser }, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            full_name: fullName,
          },
        },
      });

      if (signUpError) {
        console.error('Sign-up error:', signUpError.message);
        return { error: signUpError }
      }

      if (newUser && session) {
        try {
          await createBasicProfile(newUser.id, email, username);
          
          await fetchProfile(newUser, session);
          console.log('✅ Sign-up and profile creation successful');
        } catch (profileError) {
          console.error("Error during post-signup profile creation:", profileError);
          return { error: { message: 'Signed up, but failed to create profile.' } };
        }
      }

      return { error: null }
    } catch (err: unknown) {
      const error = err as { message: string };
      console.error('Unexpected error during sign-up:', error);
      return { error: { message: error.message || 'An unexpected error occurred.' } };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        console.error('Sign-in error:', error.message);
        return { error: { message: error.message } };
      }
      return { error: null };
    } catch (err: unknown) {
      const error = err as { message: string };
      console.error('Unexpected error during sign-in:', error);
      return { error: { message: error.message || 'An unexpected error occurred.' } };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    console.log('Signing out...');
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Sign-out error:', error);
    } else {
      setUser(null);
      setSession(null);
      setProfile(null);
      console.log('✅ Signed out successfully');
    }
  };

  const setGuestMode = (guest: boolean) => {
    setIsGuest(guest)
    try {
      if (guest) {
        localStorage.setItem('guestMode', 'true')
      } else {
        localStorage.removeItem('guestMode')
      }
    } catch(e) {
      console.error("Could not set guest mode in local storage", e)
    }
  }

  const clearGuestMode = () => {
    setIsGuest(false)
    try {
      localStorage.removeItem('guestMode')
    } catch(e) {
      console.error("Could not clear guest mode from local storage", e)
    }
  }

  const forceAuthComplete = () => {
    console.log('Forcing auth completion manually...');
    setLoading(false);
  };

  const refreshSession = async () => {
    console.log('Manual session refresh triggered...');
    const { data, error } = await supabase.auth.refreshSession();
    if (error) {
      console.error('Manual refresh failed:', error);
    } else {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      console.log('✅ Session refreshed manually');
    }
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    isGuest,
    setGuestMode,
    clearGuestMode,
    profile,
    refreshProfile,
    forceAuthComplete,
    refreshSession,
    profileError,
    retryFetchProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}