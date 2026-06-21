import React, { useState, useEffect, Suspense, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSearch } from '../contexts/SearchContext'
import { supabase, retryRequest } from '../lib/supabase'
import { printImageDiagnostics } from '../lib/imageDiagnostics'
import { validateImageUrl } from '../lib/utils'

interface Story {
  id: string
  user_id: string
  content: string
  image_url?: string
  emotion: string
  created_at: string
  profiles?: {
    username: string
    full_name: string | null
    avatar_url: string | null
  }
  likes_count?: number
  comments_count?: number
  is_liked?: boolean
  is_following?: boolean
}

const StoryCard = React.lazy(() => import('./StoryCard'))

const STORIES_PER_PAGE = 5

const StoryCardSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 p-6 animate-pulse">
    <div className="flex items-center mb-4">
      <div className="w-12 h-12 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
      <div className="ml-4 flex-1">
        <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-1/2"></div>
      </div>
    </div>
    <div className="space-y-3">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-full"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-5/6"></div>
    </div>
    <div className="mt-4 h-40 bg-gray-300 dark:bg-gray-600 rounded-lg"></div>
  </div>
);

const StoryFeed: React.FC = () => {
  const { user, isGuest, loading: authLoading } = useAuth()
  const { searchQuery, selectedEmotions, isSearchActive } = useSearch()
  const [stories, setStories] = useState<Story[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [troubleshootingTips, setTroubleshootingTips] = useState<string | null>(null)
  const [tab, setTab] = useState<'all' | 'mine'>('all')
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [showDiagnostics, setShowDiagnostics] = useState(false)

  const handleImageDiagnostics = async () => {
    console.log('🔍 Running image diagnostics...');
    setShowDiagnostics(true);
    try {
      await printImageDiagnostics();
    } catch (error) {
      console.error('Error running diagnostics:', error);
    } finally {
      setShowDiagnostics(false);
    }
  };

  // Add this to window for easy access in browser console
  if (typeof window !== 'undefined') {
    (window as any).checkImages = async () => {
      console.log('🔍 Checking images in current stories...');
      console.log('Current stories:', stories);
      
      const storiesWithImages = stories.filter(s => s.image_url);
      console.log(`📊 Stories with images: ${storiesWithImages.length}/${stories.length}`);
      
      storiesWithImages.forEach((story, index) => {
        console.log(`${index + 1}. Story: ${story.content.substring(0, 30)}...`);
        console.log(`   Image URL: ${story.image_url}`);
        console.log(`   Valid URL: ${validateImageUrl(story.image_url || '')}`);
      });
    };
  }

  useEffect(() => {
    // Re-enable real-time subscriptions with better error handling
    console.log('Setting up real-time subscriptions for stories feed');
    
    const handleInserts = (payload: any) => {
      console.log('New story insert received:', payload.new);
      setStories(currentStories => {
        if (currentStories.find(s => s.id === payload.new.id)) {
          return currentStories;
        }
        return [payload.new, ...currentStories];
      });
    };

    const handleUpdates = (payload: any) => {
      console.log('Story update received:', payload.new);
      setStories(currentStories => 
        currentStories.map(story => 
          story.id === payload.new.id ? { ...story, ...payload.new } : story
        )
      );
    };

    const handleDeletes = (payload: any) => {
      console.log('Story delete received:', payload.old);
      setStories(currentStories => 
        currentStories.filter(story => story.id !== payload.old.id)
      );
    };

    try {
      const storiesChannel = supabase
        .channel('stories_feed')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'stories' }, handleInserts)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'stories' }, handleUpdates)
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'stories' }, handleDeletes)
        .subscribe((status) => {
          console.log('Real-time subscription status:', status);
          if (status === 'SUBSCRIBED') {
            console.log('✅ Real-time subscriptions enabled successfully');
          } else if (status === 'CHANNEL_ERROR') {
            console.warn('⚠️ Real-time subscription error - continuing without real-time updates');
          }
        });

      return () => {
        console.log('Cleaning up real-time subscriptions');
        supabase.removeChannel(storiesChannel);
      };
    } catch (error) {
      console.error('Error setting up real-time subscriptions:', error);
      console.log('Continuing without real-time updates');
    }
  }, []);

  // Debug log to confirm mounting
  if (import.meta.env.DEV) {
    console.log('StoryFeed mounted', { 
      user: user ? {
        id: user.id,
        email: user.email,
        created_at: user.created_at
      } : null, 
      isGuest, 
      authLoading 
    });
    console.log('Full user object:', user);
    console.log('Full auth state:', { user, isGuest, authLoading });
    console.log('Current stories state:', { storiesCount: stories.length, loading, error });
  }

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const fetchStories = useCallback(async (currentPage: number, isInitialLoad = false) => {
    console.log('🚀 Starting to fetch stories...', { currentPage, isInitialLoad, tab, user: !!user })
    
    if (isInitialLoad) {
      setLoading(true)
      setStories([])
    } else {
      setLoadingMore(true)
    }
    setError(null)
    setTroubleshootingTips(null)

    // Add timeout for better UX
    const timeoutId = setTimeout(() => {
      if (isInitialLoad && loading) {
        console.log('⏰ Loading timeout reached, showing error');
        setError('Loading is taking longer than expected. Please check your connection and try again.');
        setLoading(false);
      }
    }, 10000); // 10 second timeout

    try {
      // Handle unauthenticated users - temporarily allow guest mode to fetch stories
      console.log('🚀 Checking auth conditions: user=', !!user, 'isGuest=', isGuest);
      if (!user && !isGuest) {
        console.log('User not authenticated and not in guest mode, skipping story fetch');
        setStories([]);
        setLoading(false);
        setHasMore(false);
        clearTimeout(timeoutId);
        return;
      }

      // TEMPORARY: Allow guest mode to fetch stories for testing
      console.log('🚀 Proceeding with story fetch (user:', !!user, 'isGuest:', isGuest, ')');
      
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseKey) {
        throw new Error('Missing Supabase environment variables');
      }
      
      // Add a quick probe + timeout to surface env/CORS early instead of stalling
      const withTimeout = async <T,>(fn: () => Promise<T>, ms = 8000, label = 'operation'): Promise<T> => {
        let timeoutId: any;
        const timeout = new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
        });
        try {
          const result = await Promise.race([fn(), timeout]);
          clearTimeout(timeoutId);
          return result as T;
        } catch (e) {
          clearTimeout(timeoutId);
          throw e;
        }
      };

      // Probe: minimal query to detect connectivity/env issues fast
      console.log('🧪 Probing Supabase connectivity with minimal query...');
      try {
        const probeResult: any = await withTimeout(async () => await supabase.from('stories').select('id').limit(1) as any, 6000, 'supabase probe');
        if (probeResult?.error) {
          console.warn('⚠️ Probe returned error:', probeResult.error);
        }
      } catch (probeErr) {
        console.error('❌ Probe failed:', probeErr);
        throw new Error('Unable to reach database (probe). Please verify environment keys and network/CORS.');
      }

      // Fetch stories with a LEFT JOIN on profiles. If this fails, we will fallback.
      console.log('🚀 FETCHING STORIES: Getting stories with profiles (left join)...');
      
      // Calculate offset for pagination
      const offset = currentPage * STORIES_PER_PAGE;
      
      // Optimized query - only select what we need
      let query = supabase
        .from('stories')
        .select(`
          id,
          user_id,
          content,
          image_url,
          emotion,
          created_at,
          profiles (
            username,
            full_name,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + STORIES_PER_PAGE - 1);
      
      // Add filters if needed
      if (tab === 'mine' && user) {
        query = query.eq('user_id', user.id);
        console.log('🔍 Filtering for user stories:', user.id);
      }
      
      if (selectedEmotions.length > 0) {
        query = query.in('emotion', selectedEmotions);
        console.log('🔍 Filtering by emotions:', selectedEmotions);
      }
      
      if (searchQuery.trim()) {
        query = query.ilike('content', `%${searchQuery.trim()}%`);
        console.log('🔍 Filtering by search:', searchQuery.trim());
      }
      
      console.log('🌐 Executing optimized Supabase query (left join)...');
      
      let storiesData: any[] | null = null;
      try {
        const joinResult: any = await withTimeout(async () => await query as any, 8000, 'stories fetch');
        if (joinResult?.error) throw joinResult.error;
        storiesData = joinResult?.data as any[] | null;
      } catch (joinErr: any) {
        console.warn('⚠️ Left join query failed or timed out, falling back to two-step fetch:', joinErr?.message || joinErr);
        // Fallback A: fetch stories only
        const baseQuery = supabase
          .from('stories')
          .select('id,user_id,content,image_url,emotion,created_at')
          .order('created_at', { ascending: false })
          .range(offset, offset + STORIES_PER_PAGE - 1);
        let baseData: any[] | null = null;
        try {
          const baseResult: any = await withTimeout(async () => await baseQuery as any, 8000, 'stories base fetch');
          if (baseResult?.error) throw baseResult.error;
          baseData = baseResult?.data as any[] | null;
        } catch (baseErr) {
          console.error('❌ Base stories fetch failed:', baseErr);
          throw new Error('Failed to load stories. Please try again later.');
        }

        // Fallback B: fetch profiles via IN(...) and merge (may be blocked by RLS)
        const userIds = Array.from(new Set((baseData || []).map(s => s.user_id)));
        let profilesByUser: Record<string, { username: string; full_name: string | null; avatar_url: string | null }> = {};
        if (userIds.length > 0) {
          try {
            const profQuery = supabase
              .from('profiles')
              .select('id,username,full_name,avatar_url')
              .in('id', userIds);
            const profRes: any = await withTimeout(async () => await profQuery as any, 6000, 'profiles fetch');
            if (profRes?.error) throw profRes.error;
            (profRes?.data || []).forEach((p: any) => {
              profilesByUser[p.id] = { username: p.username, full_name: p.full_name, avatar_url: p.avatar_url };
            });
          } catch (profCatch) {
            console.warn('⚠️ Profiles fetch blocked/unavailable. Rendering with placeholders.');
          }
        }

        storiesData = (baseData || []).map(s => ({
          ...s,
          profiles: profilesByUser[s.user_id] || null,
        }));
      }
      
      console.log('✅ Stories fetch successful! Got', storiesData?.length || 0, 'stories');
 
      const stories = storiesData || [];
      console.log('✅ Successfully fetched', stories.length, 'stories (with profiles or placeholders)');

      if (stories.length === 0) {
        console.log('📭 No stories found');
        
        // TEMPORARY: Add some test stories for debugging
        if (isInitialLoad && import.meta.env.DEV) {
          console.log('🧪 Adding test stories for debugging...');
          const testStories: Story[] = [
            {
              id: 'test-1',
              user_id: 'test-user-1',
              content: 'This is a test story to verify the UI is working correctly. If you can see this, the rendering is working but the database connection might have issues.',
              emotion: 'joy',
              created_at: new Date().toISOString(),
              profiles: {
                username: 'testuser1',
                full_name: 'Test User 1',
                avatar_url: null
              },
              likes_count: 5,
              comments_count: 2
            },
            {
              id: 'test-2',
              user_id: 'test-user-2',
              content: 'Another test story to check if the StoryCard component is rendering properly. This helps us debug the issue.',
              emotion: 'reflection',
              created_at: new Date(Date.now() - 3600000).toISOString(),
              profiles: {
                username: 'testuser2',
                full_name: 'Test User 2',
                avatar_url: null
              },
              likes_count: 3,
              comments_count: 1
            }
          ];
          setStories(testStories);
          setHasMore(false);
          setPage(currentPage);
          clearTimeout(timeoutId);
          return;
        }
        
        setStories(prev => isInitialLoad ? [] : prev);
        setHasMore(false);
        setPage(currentPage);
        clearTimeout(timeoutId);
        return;
      }

      // Format stories with real profile data from the join query
      const formattedStories = stories.map((story: any) => {
        // Handle the profiles data from the join query
        let profile = null;
        if (story.profiles) {
          // profiles might be an array from the join
          profile = Array.isArray(story.profiles) ? story.profiles[0] : story.profiles;
        }
        
        return {
          ...story,
          profiles: profile || {
            username: `User_${story.user_id.substring(0, 8)}`,
            full_name: null,
            avatar_url: null
          },
          likes_count: 0,
          comments_count: 0,
        };
      }) as Story[];

      console.log('🎉 Successfully formatted', formattedStories.length, 'stories with profiles');
      
      // Update state
      setStories(prev => isInitialLoad ? formattedStories : [...prev, ...formattedStories]);
      setHasMore(stories.length === STORIES_PER_PAGE);
      setPage(currentPage);

    } catch (err: unknown) {
      console.error('❌ Error in fetchStories:', err);
      
      // Show a clear error message
      setError('Unable to load stories at the moment. Please try again later.');
      setTroubleshootingTips('The database connection is taking longer than expected. This might be temporary.');
      
      // Set empty stories to prevent crashes
      setStories(prev => isInitialLoad ? [] : prev);
      setHasMore(false);
      setPage(currentPage);
    } finally {
      clearTimeout(timeoutId);
      if (isInitialLoad) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  }, [tab, user, selectedEmotions, searchQuery, isOnline, isGuest])

  useEffect(() => {
    console.log('🔄 useEffect triggered', { authLoading, user, isGuest });
    
    if (authLoading) {
      console.log('🔄 Auth still loading, skipping fetch');
      return;
    }
    
    console.log('🔄 Auth state changed, fetching stories...', { authLoading, user, isGuest });
    
    // Call fetchStories directly
    fetchStories(0, true);
    
  }, [authLoading, tab, selectedEmotions, searchQuery, fetchStories]) // Added fetchStories back to dependencies

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      fetchStories(page + 1, false);
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await retryRequest(
        async () => supabase.from('stories').delete().eq('id', id),
        2,
        1000
      );
      setStories((prev) => prev.filter((story) => story.id !== id));
    } catch (error) {
      console.error('Error deleting story:', error);
    }
  }

  if (authLoading) {
    return (
      <div className="space-y-6">
        {[...Array(2)].map((_, i) => (
          <StoryCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 rounded-xl p-6 mb-6 border border-pink-100 dark:border-pink-800">
        <div className="text-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent mb-2">
            Welcome to Self Script
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Share your stories, connect with others, and build meaningful connections through authentic storytelling.
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <span>✨ Share your experiences</span>
            <span>💬 Connect with others</span>
            <span>🌱 Grow together</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-4 border-b">
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-2 text-lg font-semibold ${tab === 'all' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-500'}`}
        >
          All Stories
        </button>
        {!isGuest && (
          <button
            onClick={() => setTab('mine')}
            className={`px-4 py-2 text-lg font-semibold ${tab === 'mine' ? 'text-blue-500 border-b-2 border-blue-500' : 'text-gray-500'}`}
          >
            My Stories
          </button>
        )}
        <button
          onClick={() => fetchStories(0, true)}
          disabled={loading}
          className="ml-auto px-3 py-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors duration-200 flex items-center space-x-1"
          title="Refresh stories"
        >
          <span className={`text-lg ${loading ? 'animate-spin' : ''}`}>🔄</span>
          <span className="hidden sm:inline text-sm">Refresh</span>
        </button>
      </div>

      {/* Network Status Indicator */}
      {!isOnline && !error && (
        <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg mb-4">
          <p className="text-yellow-800 dark:text-yellow-200">
            <span className="font-medium">⚠️ You are currently offline.</span>
            <br />
            <span className="text-sm">Please check your internet connection to load stories.</span>
          </p>
        </div>
      )}

      {loading && stories.length === 0 && (
        <div className="space-y-6">
          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg mb-4">
            <div className="flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-blue-700 dark:text-blue-300 font-medium">🚀 Fast loading stories...</span>
            </div>
          </div>
          {[...Array(2)].map((_, i) => (
            <StoryCardSkeleton key={i} />
          ))}
        </div>
      )}

      {error && (
        <div className="text-center p-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="mb-4">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-800 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">⚠️</span>
            </div>
            <h3 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">Unable to Load Stories</h3>
            <p className="text-red-600 dark:text-red-300">{error}</p>
          </div>
          
          {troubleshootingTips && (
            <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200 font-medium mb-2">💡 Troubleshooting Tips:</p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                {troubleshootingTips}
                {(error.includes('network') || error.includes('Network')) && (
                  <a href="/NETWORK_TROUBLESHOOTING.md" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline ml-1">
                    View Guide
                  </a>
                )}
              </p>
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <button
              onClick={() => fetchStories(0, true)}
              disabled={loading}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-lg font-medium transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Retrying...</span>
                </>
              ) : (
                <>
                  <span>🔄</span>
                  <span>Try Again</span>
                </>
              )}
            </button>
            
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center space-x-2"
            >
              <span>🔄</span>
              <span>Refresh Page</span>
            </button>
          </div>
        </div>
      )}

      {!loading && stories.length === 0 && !error && (
        <div className="text-center p-8">
          <p className="text-2xl font-bold">No stories found.</p>
          <p className="text-gray-500 mt-2">
            {isSearchActive ? 'Try adjusting your search or filters.' : 'Why not be the first to share a story?'}
          </p>
        </div>
      )}

      <div className="space-y-6">
        <Suspense fallback={<div className="text-center p-4">Loading story...</div>}>
          {stories.map(story => (
            <Suspense key={story.id} fallback={<StoryCardSkeleton />}>
              <StoryCard
                story={story}
                onDelete={() => handleDelete(story.id)}
              />
            </Suspense>
          ))}
        </Suspense>
      </div>

      {hasMore && !loadingMore && !loading && stories.length > 0 && (
        <div className="text-center mt-6">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400"
          >
            {loadingMore ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
       {loadingMore && (
        <div className="space-y-6 mt-4">
          <StoryCardSkeleton />
        </div>
      )}
    </div>
  )
}

export default StoryFeed
