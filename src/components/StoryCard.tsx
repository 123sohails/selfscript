import React, { useState, useEffect, useCallback } from 'react'
import { Heart, MessageCircle, Share2, Calendar, User, MoreHorizontal, X, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNotifications } from '../contexts/NotificationContext'
import { supabase, retryRequest, safeChannelSubscription } from '../lib/supabase'
import { logImageError, validateImageUrl } from '../lib/utils'
import CommentSection from './CommentSection'
import InstagramProfileModal from './InstagramProfileModal'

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

interface StoryCardProps {
  story: Story
  onDelete?: (id: string) => void
  canDelete?: boolean
  onClose?: () => void
}

const emotionColors = {
  joy: 'from-yellow-400 to-orange-500',
  reflection: 'from-purple-400 to-indigo-500',
  support: 'from-green-400 to-teal-500',
  gratitude: 'from-pink-400 to-rose-500',
  growth: 'from-blue-400 to-cyan-500',
  challenge: 'from-red-400 to-pink-500',
  life_experience: 'from-purple-500 to-indigo-600',
  happy_moment: 'from-yellow-300 to-orange-400',
  struggle: 'from-red-500 to-orange-500',
  plans: 'from-indigo-400 to-blue-500',
  love: 'from-red-400 to-pink-400',
  sadness: 'from-blue-300 to-blue-600',
  anger: 'from-red-600 to-yellow-500',
  surprise: 'from-yellow-300 to-orange-400',
  hope: 'from-green-300 to-blue-400',
  peace: 'from-gray-300 to-blue-200',
  fear: 'from-gray-600 to-black',
  confusion: 'from-yellow-200 to-gray-400',
  pride: 'from-yellow-400 to-orange-300',
  relief: 'from-green-200 to-blue-200'
}

const emotionEmojis = {
  joy: '😊',
  reflection: '🤔',
  support: '🤗',
  gratitude: '🙏',
  growth: '🌱',
  challenge: '💪',
  life_experience: '🌟',
  happy_moment: '🎉',
  struggle: '💪',
  plans: '🗓️',
  love: '❤️',
  sadness: '😢',
  anger: '😠',
  surprise: '😲',
  hope: '🌈',
  peace: '🕊️',
  fear: '😨',
  confusion: '😕',
  pride: '🏅',
  relief: '😌'
}

const emotionLabels = {
  joy: 'Joy',
  reflection: 'Reflection',
  support: 'Support',
  gratitude: 'Gratitude',
  growth: 'Growth',
  challenge: 'Challenge',
  life_experience: 'Life Experience',
  happy_moment: 'Happy Moment',
  struggle: 'Struggle',
  plans: 'Plans',
  love: 'Love',
  sadness: 'Sadness',
  anger: 'Anger',
  surprise: 'Surprise',
  hope: 'Hope',
  peace: 'Peace',
  fear: 'Fear',
  confusion: 'Confusion',
  pride: 'Pride',
  relief: 'Relief'
}

// Define a type for the user profile to be viewed in the modal
interface ProfileView {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio?: string | null;
}

const StoryCard = React.memo(function StoryCard({ story, onDelete, canDelete, onClose }: StoryCardProps) {
  const { user, isGuest, loading: authLoading } = useAuth()
  const { showSuccess, showError } = useNotifications()
  const [isImageLoaded, setIsImageLoaded] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [likesCount, setLikesCount] = useState(story.likes_count || 0)
  const [commentsCount, setCommentsCount] = useState(story.comments_count || 0)
  const [isLiked, setIsLiked] = useState(story.is_liked || false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<ProfileView | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [followerCount, setFollowerCount] = useState<number | null>(null)
  const [likeAnimation, setLikeAnimation] = useState(false)
  const [commentAnimation, setCommentAnimation] = useState(false)
  const [showLikers, setShowLikers] = useState(false)
  const [likers, setLikers] = useState<ProfileView[]>([])
  const [likersLoading, setLikersLoading] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Function to refresh counts from server
  const refreshCounts = useCallback(async () => {
    // Skip database calls for sample stories
    if (story.id.startsWith('sample-')) {
      console.log('Skipping database calls for sample story:', story.id);
      return;
    }
    
    try {
      // Get updated like count
      const { count: likeCount } = await retryRequest(
        async () => supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('story_id', story.id),
        2,
        1000
      )

      // Get updated comment count
      const { count: commentCount } = await retryRequest(
        async () => supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('story_id', story.id),
        2,
        1000
      )

      setLikesCount(likeCount ?? 0)
      setCommentsCount(commentCount ?? 0)
    } catch (error) {
      console.error('Error refreshing counts:', error)
    }
  }, [story.id]);

  useEffect(() => {
    let mounted = true;

    // Fetch initial counts when the component mounts
    refreshCounts();

    const checkFollow = async () => {
      // Skip database calls for sample stories
      if (story.id.startsWith('sample-') || !user || isGuest || story.user_id === user.id) return;
      try {
        const { data } = await retryRequest(
          async () => supabase.from('follows')
            .select('id')
            .eq('follower_id', user.id)
            .eq('following_id', story.user_id)
            .maybeSingle(),
          2,
          1000
        );
        if (mounted) setIsFollowing(!!data);
      } catch (error) {
        console.error('Error checking follow status:', error);
      }
    };
    const fetchFollowerCount = async () => {
      // Skip database calls for sample stories
      if (story.id.startsWith('sample-')) return;
      try {
        const { count } = await retryRequest(
          async () => supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', story.user_id),
          2,
          1000
        );
        if (mounted) setFollowerCount(count ?? 0);
      } catch (error) {
        console.error('Error fetching follower count:', error);
      }
    };
    
    checkFollow();
    fetchFollowerCount();

    // Re-enable real-time subscriptions for likes and comments with better error handling
    console.log('Setting up real-time subscriptions for StoryCard');
    
    try {
      const likesChannel = supabase
        .channel(`likes_${story.id}`)
        .on('postgres_changes', 
          { event: '*', schema: 'public', table: 'likes', filter: `story_id=eq.${story.id}` }, 
          (payload) => {
            console.log('Like change received:', payload);
            refreshCounts();
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`✅ Likes subscription enabled for story ${story.id}`);
          } else if (status === 'CHANNEL_ERROR') {
            console.warn(`⚠️ Likes subscription error for story ${story.id}`);
          }
        });

      const commentsChannel = supabase
        .channel(`comments_${story.id}`)
        .on('postgres_changes', 
          { event: '*', schema: 'public', table: 'comments', filter: `story_id=eq.${story.id}` }, 
          (payload) => {
            console.log('Comment change received:', payload);
            refreshCounts();
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`✅ Comments subscription enabled for story ${story.id}`);
          } else if (status === 'CHANNEL_ERROR') {
            console.warn(`⚠️ Comments subscription error for story ${story.id}`);
          }
        });

      return () => { 
        mounted = false;
        console.log('Cleaning up StoryCard real-time subscriptions');
        supabase.removeChannel(likesChannel);
        supabase.removeChannel(commentsChannel);
      };
    } catch (error) {
      console.error('Error setting up StoryCard real-time subscriptions:', error);
      console.log('Continuing without real-time updates for this story');
      return () => { 
        mounted = false; 
      };
    }

    return () => { 
      mounted = false; 
    };
  }, [user, isGuest, story.user_id, story.id, refreshCounts]);

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return date.toLocaleDateString()
  }

  const handleLike = async () => {
    console.log('Like button clicked', { user: !!user, isGuest, authLoading, storyId: story.id });
    
    // Prevent actions on sample stories
    if (story.id.startsWith('sample-')) {
      showError('This is a sample story. Please wait for real stories to load.');
      return;
    }
    
    if (authLoading) {
      console.log('Auth still loading, please wait...');
      showError('Please wait while we verify your authentication...');
      return;
    }
    
    if (!user || isGuest) {
      console.log('User not authenticated or in guest mode');
      showError('Please sign in to like stories')
      return
    }

    // Optimistic update for better UX
    const previousLikesCount = likesCount
    const previousIsLiked = isLiked
    
    console.log('Optimistic update:', { previousLikesCount, previousIsLiked, newLikesCount: isLiked ? likesCount - 1 : likesCount + 1, newIsLiked: !isLiked });
    
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1)
    setIsLiked(!isLiked)
    
    // Trigger animation
    setLikeAnimation(true)
    setTimeout(() => setLikeAnimation(false), 300)

    try {
      if (isLiked) {
        // Unlike
        console.log('Attempting to unlike story:', story.id);
        const { error } = await retryRequest(
          async () => supabase
            .from('likes')
            .delete()
            .eq('user_id', user.id)
            .eq('story_id', story.id),
          2,
          1000
        )
        if (error) {
          console.error('Error unliking story:', error);
          throw error;
        }
        console.log('Story unliked successfully');
        showSuccess('Story unliked')
      } else {
        // Like
        console.log('Attempting to like story:', story.id);
        const { error } = await retryRequest(
          async () => supabase
            .from('likes')
            .insert({
              user_id: user.id,
              story_id: story.id
            }),
          2,
          1000
        )
        if (error) {
          console.error('Error liking story:', error);
          throw error;
      }
        console.log('Story liked successfully');
        showSuccess('Story liked!')
      }
      
      // Refresh counts after successful operation
      console.log('Refreshing counts...');
      await refreshCounts()
    } catch (likeError) {
      console.error('Error toggling like:', likeError)
      // Revert optimistic update on error
      console.log('Reverting optimistic update due to error');
      setLikesCount(previousLikesCount)
      setIsLiked(previousIsLiked)
      showError('Failed to update like. Please try again.')
    }
  }

  const handleFollow = async () => {
    // Prevent actions on sample stories
    if (story.id.startsWith('sample-')) {
      showError('This is a sample story. Please wait for real stories to load.');
      return;
    }
    
    if (!user || isGuest || story.user_id === user.id) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await retryRequest(
          async () => supabase.from('follows')
            .delete()
            .eq('follower_id', user.id)
            .eq('following_id', story.user_id),
          2,
          1000
        );
        setIsFollowing(false);
      } else {
        await retryRequest(
          async () => supabase.from('follows').insert({
            follower_id: user.id,
            following_id: story.user_id
          }),
          2,
          1000
        );
        setIsFollowing(true);
      }
    } catch (followError) {
      console.error('Error toggling follow:', followError)
    } finally {
      setFollowLoading(false)
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/story/${story.id}`
    try {
      if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url)
      showSuccess('Story link copied to clipboard!')
      } else {
        // Fallback for non-secure contexts or when clipboard API is not available
        const textArea = document.createElement('textarea')
        textArea.value = url
        textArea.style.position = 'fixed'
        textArea.style.left = '-999999px'
        textArea.style.top = '-999999px'
        document.body.appendChild(textArea)
        textArea.focus()
        textArea.select()
        
        try {
          document.execCommand('copy')
          showSuccess('Story link copied to clipboard!')
        } catch (fallbackError) {
          console.error('Fallback copy failed:', fallbackError)
          // Show URL for manual copy
          showError('Could not copy automatically. Please copy this URL manually: ' + url)
        } finally {
          document.body.removeChild(textArea)
        }
      }
    } catch (shareError) {
      console.error('Failed to copy link:', shareError)
      showError('Could not copy link to clipboard. Please copy this URL manually: ' + url)
    }
  }

  const handleDelete = async () => {
    if (!onDelete) return;
    
    setDeleteLoading(true);
    try {
      // Call the parent's onDelete function
      await onDelete(story.id);
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting story:', error);
      showError('Failed to delete story. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const openProfileModal = async () => {
    console.log('Opening profile modal for user:', story.user_id);
    if (!story.profiles) {
      console.log('No profile data available');
      return;
    }
    setProfileLoading(true);
    try {
      console.log('Fetching profile data from database...');
      const { data, error: profileError } = await retryRequest(
        async () => supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, bio')
          .eq('id', story.user_id)
          .single(),
        2,
        1000
      )
      if (profileError) {
        console.error('Profile fetch error:', profileError);
        throw profileError;
      }

      if (data) {
        console.log('Profile data fetched successfully:', data);
        setSelectedProfile({
          id: data.id,
          username: data.username,
          full_name: data.full_name,
          avatar_url: data.avatar_url,
          bio: data.bio
        });
      }
      
      setProfileModalOpen(true);
      console.log('Profile modal opened');
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setProfileLoading(false);
    }
  }

  const fetchLikers = async () => {
    if (showLikers) {
      setShowLikers(false)
      return
    }

    setLikersLoading(true)
    try {
      const { data, error } = await retryRequest(
        async () =>
          supabase
            .from('likes')
            .select('profiles(id, username, full_name, avatar_url)')
            .eq('story_id', story.id),
        2,
        1000
      )

      if (error) throw error

      const validLikers = data
        .map((like: any) => like.profiles)
        .filter((profile: ProfileView | null) => profile !== null) as ProfileView[]

      setLikers(validLikers)
      setShowLikers(true)
    } catch (error) {
      console.error('Error fetching likers:', error)
    } finally {
      setLikersLoading(false)
    }
  }

  const handleCommentAdded = useCallback(() => {
    // Refresh comment count when a new comment is added
    refreshCounts()
    // Trigger comment animation
    setCommentAnimation(true)
    setTimeout(() => setCommentAnimation(false), 300)
  }, [refreshCounts])

  const timeAgo = formatTimeAgo(story.created_at)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <button
              onClick={openProfileModal}
              className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
            >
            <img
              src={story.profiles?.avatar_url || `https://api.dicebear.com/8.x/initials/svg?seed=${story.profiles?.username}`}
              alt={story.profiles?.username}
              className="w-10 h-10 rounded-full object-cover"
              onError={(e) => {
                logImageError(story.profiles?.avatar_url || '', 'avatar');
                // Fallback to initials avatar
                const target = e.target as HTMLImageElement;
                const fallbackUrl = `https://api.dicebear.com/8.x/initials/svg?seed=${story.profiles?.username || 'User'}`;
                if (target.src !== fallbackUrl) {
                  target.src = fallbackUrl;
                } else {
                  // If fallback also fails, show a simple placeholder
                  target.style.display = 'none';
                  const placeholder = document.createElement('div');
                  placeholder.className = 'w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm';
                  placeholder.textContent = (story.profiles?.username || 'U').charAt(0).toUpperCase();
                  target.parentNode?.insertBefore(placeholder, target);
                }
              }}
              onLoad={() => {
                console.log('Avatar loaded successfully for:', story.profiles?.username);
              }}
            />
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100">
                {story.profiles?.full_name || story.profiles?.username}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{timeAgo}</p>
            </div>
            </button>
          </div>
          {user?.id === story.user_id && onDelete && (
            <button 
              onClick={() => setShowDeleteModal(true)}
              className="text-gray-400 hover:text-red-500 transition-colors duration-200 p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
              title="Delete story"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Emotion Display */}
        {story.emotion && (
          <div className="mb-4">
            <div className={`inline-flex items-center space-x-2 px-3 py-2 rounded-full bg-gradient-to-r ${emotionColors[story.emotion as keyof typeof emotionColors] || 'from-gray-400 to-gray-500'} text-white text-sm font-medium`}>
              <span className="text-lg">{emotionEmojis[story.emotion as keyof typeof emotionEmojis] || '😊'}</span>
              <span>{emotionLabels[story.emotion as keyof typeof emotionLabels] || story.emotion}</span>
            </div>
          </div>
        )}

        <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
          {story.content}
        </p>
      </div>

      {story.image_url && validateImageUrl(story.image_url) && (
        <div className="px-6 mb-4">
          <img
            src={story.image_url}
            alt="Story image"
            className="w-full max-h-[400px] object-cover rounded-lg"
            onError={(e) => {
              logImageError(story.image_url || '', 'story');
              // Hide the image container on error and show a fallback
              const target = e.target as HTMLImageElement;
              const container = target.parentElement;
              if (container) {
                container.innerHTML = `
                  <div class="w-full h-48 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <div class="text-center text-gray-500 dark:text-gray-400">
                      <svg class="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                      </svg>
                      <p class="text-sm">Image unavailable</p>
                    </div>
                  </div>
                `;
              }
            }}
            onLoad={() => {
              console.log('Image loaded successfully:', story.image_url);
            }}
          />
        </div>
      )}

      <div className="px-6 pb-6">
        {/* Action Buttons */}
        <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 pt-4 border-t border-gray-200 dark:border-gray-700">
          {/* Left side: Likes */}
          <div className="flex items-center space-x-3">
              <button
                  onClick={handleLike}
                  disabled={!user || isGuest || authLoading}
                  className={`flex items-center space-x-2 hover:text-red-500 transition-colors duration-200 disabled:cursor-not-allowed group ${likeAnimation ? 'animate-like' : ''} ${isLiked ? 'text-red-500' : ''}`}
              >
                  <Heart className={`w-5 h-5 group-hover:fill-red-100 ${isLiked ? 'fill-red-500' : 'fill-none'}`} />
              </button>
              <button onClick={fetchLikers} className="text-sm font-medium hover:underline" disabled={likesCount === 0}>
                  {likesCount} {likesCount === 1 ? 'like' : 'likes'}
              </button>
          </div>

          {/* Right side: Comments and Share */}
          <div className="flex items-center space-x-4">
              <button
                  onClick={() => {
                    console.log('Comment button clicked', { showComments, storyId: story.id });
                    setShowComments(!showComments);
                  }}
                  className={`flex items-center space-x-2 hover:text-blue-500 transition-colors duration-200 ${commentAnimation ? 'animate-like' : ''}`}
              >
                  <MessageCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">{commentsCount}</span>
              </button>
              <button
                  onClick={handleShare}
                  className="flex items-center space-x-2 hover:text-green-500 transition-colors duration-200"
              >
                  <Share2 className="w-5 h-5" />
                  <span className="text-sm font-medium hidden sm:inline">Share</span>
              </button>
          </div>
        </div>
      </div>
      
      {/* Comment Section */}
      {showComments && (
        <CommentSection 
          storyId={story.id} 
          onCommentAdded={handleCommentAdded}
        />
      )}
      
      {/* Likers Modal */}
      {showLikers && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50" onClick={() => setShowLikers(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-sm w-full max-h-[70vh] shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="font-bold text-gray-900 dark:text-gray-100">Liked by</h3>
              <button onClick={() => setShowLikers(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {likersLoading ? (
                <div className="text-center py-4 text-gray-500">Loading...</div>
              ) : likers.length > 0 ? (
                likers.map(liker => (
                  <div key={liker.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                    <img
                      src={liker.avatar_url || `https://api.dicebear.com/8.x/initials/svg?seed=${liker.username}`}
                      alt={liker.username}
                      className="w-10 h-10 rounded-full object-cover"
                      onError={(e) => {
                        console.warn('Liker avatar failed to load:', liker.avatar_url);
                        // Fallback to initials avatar
                        const target = e.target as HTMLImageElement;
                        target.src = `https://api.dicebear.com/8.x/initials/svg?seed=${liker.username}`;
                      }}
                    />
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">{liker.username}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{liker.full_name}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-4">No likes yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                  <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-lg">Delete Story</h3>
                  <p className="text-gray-500 dark:text-gray-400 text-sm">This action cannot be undone</p>
                </div>
              </div>
              
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                Are you sure you want to delete this story? This will permanently remove it and all associated comments and likes.
              </p>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
                  disabled={deleteLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 px-4 py-2 text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={deleteLoading}
                >
                  {deleteLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Instagram Profile Modal */}
      <InstagramProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        externalProfile={selectedProfile || undefined}
        loading={profileLoading}
      />
    </div>
  )
})

export default StoryCard