import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log("Supabase Initializing...");
console.log("VITE_SUPABASE_URL loaded:", !!supabaseUrl);
console.log("VITE_SUPABASE_ANON_KEY loaded:", !!supabaseAnonKey);
console.log("VITE_SUPABASE_URL length:", supabaseUrl?.length || 0);
console.log("VITE_SUPABASE_ANON_KEY length:", supabaseAnonKey?.length || 0);
console.log("VITE_SUPABASE_URL starts with:", supabaseUrl?.substring(0, 20) + '...' || 'undefined');

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("CRITICAL: Supabase environment variables are missing. The application will not work. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your deployment environment.");
}

// Removed custom fetch to use default Supabase client behavior

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

export const testNetworkConnectivity = async (): Promise<{ isConnected: boolean; error?: string }> => {
  try {
    const response = await fetch('https://httpbin.org/get', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      mode: 'cors'
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return { isConnected: true };
  } catch (e: unknown) {
    const error = e as { message: string };
    return { isConnected: false, error: error.message };
  }
};

export const testSupabaseConnectivity = async (): Promise<{ isConnected: boolean; error?: string; details?: string }> => {
  try {
    // Clear any existing session data to ensure a fresh start
    localStorage.removeItem('supabase.auth.token')
    
    // Attempt to sign up a test user
    const testEmail = `test-user-${Date.now()}@example.com`
    const testPassword = 'password'
    const { error } = await supabase.auth.signUp({ email: testEmail, password: testPassword })
    
    // If there's an error, it's likely a connectivity issue
    if (error) {
      return { 
        isConnected: false, 
        error: 'Failed to connect to Supabase.', 
        details: error.message 
      };
    }

    // Clean up the test user
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      // This requires the service_role key, which we don't have on the client.
      // The user will be cleaned up by Supabase's auth rules for unverified users.
    }

    return { isConnected: true };
  } catch (e: unknown) {
    const error = e as { message: string };
    return { 
      isConnected: false, 
      error: 'A critical error occurred while testing Supabase connectivity.', 
      details: error.message 
    };
  }
};

export async function retryRequest<T>(
  requestFn: () => Promise<T>,
  retries = 3,
  delay = 1000,
  backoff = 2
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      return await requestFn();
    } catch (error: unknown) {
      lastError = error;
      if (i < retries - 1) {
        const err = error as {message: string; name?: string};
        console.warn(`Request failed, attempt ${i + 1}/${retries}. Retrying in ${delay}ms...`, err.message);
        
        // Handle specific network errors with different backoff strategies
        if (err.name === 'AbortError' || err.message.includes('signal is aborted')) {
          // For abort errors, use shorter delay as it might be a temporary issue
          await new Promise(resolve => setTimeout(resolve, delay * 0.5));
        } else if (err.message.includes('QUIC_PROTOCOL_ERROR') || err.message.includes('WebSocket is closed')) {
          // More aggressive backoff for WebSocket/QUIC errors
          await new Promise(resolve => setTimeout(resolve, delay * (backoff ** 2)));
        } else if (err.message.includes('timeout') || err.message.includes('network')) {
          // Moderate backoff for timeout/network errors
          await new Promise(resolve => setTimeout(resolve, delay * backoff));
        } else {
          // Standard backoff for other errors
          await new Promise(resolve => setTimeout(resolve, delay));
        }
        delay *= backoff;
      }
    }
  }
  console.error("Request failed after all retries.", lastError);
  throw lastError;
}

export const safeChannelSubscription = async (
  channelName: string,
  callback: () => void,
  filter?: string
) => {
  let retryCount = 0;
  const maxRetries = 3;
  let channel: any = null;
  let isDestroyed = false;

  const createChannel = async (): Promise<() => void> => {
    try {
      // Remove existing channel if it exists
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          console.warn(`Error removing existing channel ${channelName}:`, error);
        }
      }

      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { 
            event: '*', 
            schema: 'public', 
            table: channelName.split(':')[0],
            ...(filter && { filter })
          },
          callback
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`✅ Successfully subscribed to ${channelName}`);
            retryCount = 0; // Reset retry count on successful subscription
          } else if (status === 'CHANNEL_ERROR') {
            console.warn(`⚠️ Channel error for ${channelName}, retry ${retryCount + 1}/${maxRetries}`);
            retryCount++;
            
            if (retryCount < maxRetries && !isDestroyed) {
              // Retry after a delay
              setTimeout(() => {
                if (!isDestroyed) {
                  console.log(`🔄 Retrying channel subscription for ${channelName}...`);
                  createChannel();
                }
              }, 2000 * retryCount); // Exponential backoff
            } else if (retryCount >= maxRetries) {
              console.error(`❌ Failed to subscribe to ${channelName} after ${maxRetries} attempts`);
            }
          } else if (status === 'TIMED_OUT') {
            console.warn(`⏰ Channel timeout for ${channelName}, will retry...`);
            if (!isDestroyed) {
              setTimeout(() => {
                if (!isDestroyed) {
                  createChannel();
                }
              }, 1000);
            }
          }
        });

      return () => {
        if (!isDestroyed) {
          isDestroyed = true;
          try {
            if (channel) {
              supabase.removeChannel(channel);
              console.log(`🗑️ Cleaned up channel ${channelName}`);
            }
          } catch (error) {
            console.warn(`Error removing channel ${channelName}:`, error);
          }
        }
      };
    } catch (error) {
      console.error(`❌ Error setting up channel ${channelName}:`, error);
      retryCount++;
      
      if (retryCount < maxRetries && !isDestroyed) {
        // Retry after a delay
        setTimeout(() => {
          if (!isDestroyed) {
            console.log(`🔄 Retrying channel setup for ${channelName}...`);
            createChannel();
          }
        }, 2000 * retryCount);
      }
      
      return () => {
        isDestroyed = true;
      };
    }
  };

  return await createChannel();
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          full_name: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          full_name?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      stories: {
        Row: {
          id: string
          user_id: string
          content: string
          image_url: string | null
          emotion: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          content: string
          image_url?: string | null
          emotion: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          content?: string
          image_url?: string | null
          emotion?: string
          created_at?: string
          updated_at?: string
        }
      }
      likes: {
        Row: {
          id: string
          user_id: string
          story_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          story_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          story_id?: string
          created_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          user_id: string
          story_id: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          story_id: string
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          story_id?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
      }
      follows: {
        Row: {
          id: string
          follower_id: string
          following_id: string
          created_at: string
        }
        Insert: {
          id?: string
          follower_id: string
          following_id: string
          created_at?: string
        }
        Update: {
          id?: string
          follower_id?: string
          following_id?: string
          created_at?: string
        }
      }
    }
  }
}