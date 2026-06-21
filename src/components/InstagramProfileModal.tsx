import React, { useState, useEffect, useRef } from 'react'
import { X, User, Camera, Link, Save, Upload, Users, UserPlus, UserCheck, Settings, Grid, Bookmark, Heart } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNotifications } from '../contexts/NotificationContext'
import { supabase, retryRequest } from '../lib/supabase'

interface ProfileData {
  id: string;
  username: string;
  full_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
}

interface ProfileModalProps {
  isOpen: boolean
  onClose: () => void
  externalProfile?: ProfileData
  loading?: boolean
}

interface FollowStats {
  followers: number;
  following: number;
  posts: number;
}

export default function InstagramProfileModal({ isOpen, onClose, externalProfile, loading: externalLoading }: ProfileModalProps) {
  const { user, profile, refreshProfile, loading: authLoading, isGuest } = useAuth()
  const { showSuccess, showError } = useNotifications()
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [avatarMode, setAvatarMode] = useState<'upload' | 'url'>('upload')
  const [isEditing, setIsEditing] = useState(false)
  const [followStats, setFollowStats] = useState<FollowStats>({ followers: 0, following: 0, posts: 0 })
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'posts' | 'saved' | 'liked'>('posts')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Check if this is the current user's profile
  const isOwnProfile = user && externalProfile && user.id === externalProfile.id

  useEffect(() => {
    if (externalProfile) {
      setFullName(externalProfile.full_name || '')
      setBio(externalProfile.bio || '')
      setAvatarUrl(externalProfile.avatar_url || '')
      setUsername(externalProfile.username || '')
      fetchFollowStats(externalProfile.id)
      if (user && !isGuest && !isOwnProfile) {
        checkFollowStatus(externalProfile.id)
      }
    } else if (profile) {
      setFullName(profile.full_name || '')
      setBio(profile.bio || '')
      setAvatarUrl(profile.avatar_url || '')
      setUsername(profile.username || '')
      fetchFollowStats(profile.id)
    }
  }, [profile, externalProfile, user, isGuest, isOwnProfile])

  // Form submission and utility functions
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setLoading(true)

    try {
      if (!user) throw new Error('No user found');
      
      // Validate username if it has changed
      if (username !== profile?.username) {
        const validationError = validateUsername(username)
        if (validationError) {
          showError(validationError)
          return
        }
        
        const availabilityError = await checkUsernameAvailability(username)
        if (availabilityError) {
          showError(availabilityError)
          return
        }
      }
      
      const { error } = await supabase
        .from('profiles')
        .update({
          username: username.trim(),
          full_name: fullName.trim() || null,
          bio: bio.trim() || null,
          avatar_url: avatarUrl.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)

      if (error) throw error

      await refreshProfile()
      showSuccess('Profile updated successfully!')
      setIsEditing(false)
    } catch (err: unknown) {
      const error = err as { message: string };
      showError(error.message || 'Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showError('Profile picture size must be less than 2MB')
        return
      }

      if (!file.type.startsWith('image/')) {
        showError('Please select a valid image file')
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setAvatarUrl(result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleImageUpload = () => {
    fileInputRef.current?.click()
  }

  const validateUsername = (username: string) => {
    if (username.length < 3) {
      return 'Username must be at least 3 characters long'
    }
    if (username.length > 20) {
      return 'Username must be less than 20 characters'
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return 'Username can only contain letters, numbers, and underscores'
    }
    return null
  }

  const checkUsernameAvailability = async (username: string) => {
    if (!user || username === profile?.username) return null
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username)
        .single()
      
      if (error && error.code === 'PGRST116') {
        return null // Username is available
      }
      
      if (data) {
        return 'Username is already taken'
      }
      
      return null
    } catch (error) {
      console.error('Error checking username availability:', error)
      return 'Error checking username availability'
    }
  }

  const fetchFollowStats = async (userId: string) => {
    try {
      // Get followers count
      const { count: followers } = await retryRequest(
        async () => supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', userId),
        2,
        1000
      )

      // Get following count
      const { count: following } = await retryRequest(
        async () => supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', userId),
        2,
        1000
      )

      // Get posts count
      const { count: posts } = await retryRequest(
        async () => supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', userId),
        2,
        1000
      )

      setFollowStats({
        followers: followers || 0,
        following: following || 0,
        posts: posts || 0
      })
    } catch (error) {
      console.error('Error fetching follow stats:', error)
    }
  }

  const checkFollowStatus = async (userId: string) => {
    if (!user || isGuest) return
    
    try {
      const { data } = await retryRequest(
        async () => supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', userId)
          .maybeSingle(),
        2,
        1000
      )
      setIsFollowing(!!data)
    } catch (error) {
      console.error('Error checking follow status:', error)
    }
  }

  const handleFollow = async () => {
    if (!user || isGuest || !externalProfile) return
    
    setFollowLoading(true)
    try {
      if (isFollowing) {
        // Unfollow
        await retryRequest(
          async () => supabase
            .from('follows')
            .delete()
            .eq('follower_id', user.id)
            .eq('following_id', externalProfile.id),
          2,
          1000
        )
        setIsFollowing(false)
        setFollowStats(prev => ({ ...prev, followers: prev.followers - 1 }))
        showSuccess('Unfollowed')
      } else {
        // Follow
        await retryRequest(
          async () => supabase
            .from('follows')
            .insert({
              follower_id: user.id,
              following_id: externalProfile.id
            }),
          2,
          1000
        )
        setIsFollowing(true)
        setFollowStats(prev => ({ ...prev, followers: prev.followers + 1 }))
        showSuccess('Followed')
      }
    } catch (error) {
      console.error('Error toggling follow:', error)
      showError('Failed to update follow status')
    } finally {
      setFollowLoading(false)
    }
  }

  if (!isOpen) return null;

  if (authLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-md w-full p-8 text-center">
          <p className="text-lg text-gray-700">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!externalProfile && !user && !profile) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-md w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8">
          <User className="w-16 h-16 text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Profile Data</h2>
          <p className="text-gray-600 text-center">Profile information is not available in guest mode.</p>
          <button
            onClick={onClose}
            className="mt-6 px-6 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full hover:from-pink-600 hover:to-rose-600 transition-all duration-200"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // Instagram-style profile view for external profiles
  if (externalProfile && !isEditing) {
    return (
      <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors duration-200"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
            <div>
              <h1 className="font-semibold text-gray-900">{externalProfile.username}</h1>
              <p className="text-xs text-gray-500">{followStats.posts} posts</p>
            </div>
          </div>
          {!isOwnProfile && (
            <button className="p-2 rounded-full hover:bg-gray-100">
              <Settings className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>

        {/* Profile Info */}
        <div className="px-4 py-6">
          <div className="flex items-start space-x-4">
            {/* Avatar */}
            <div className="flex-shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={externalProfile.username}
                  className="w-20 h-20 rounded-full object-cover border border-gray-200"
                />
              ) : (
                <div className="w-20 h-20 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full flex items-center justify-center">
                  <User className="w-10 h-10 text-white" />
                </div>
              )}
            </div>

            {/* Stats and Actions */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-4 mb-4">
                <div className="text-center">
                  <div className="font-semibold text-gray-900">{followStats.posts}</div>
                  <div className="text-xs text-gray-500">posts</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-900">{followStats.followers}</div>
                  <div className="text-xs text-gray-500">followers</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-900">{followStats.following}</div>
                  <div className="text-xs text-gray-500">following</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                {isOwnProfile ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex-1 px-4 py-1.5 bg-gray-100 text-gray-900 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handleFollow}
                      disabled={followLoading}
                      className={`flex-1 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isFollowing
                          ? 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                          : 'bg-blue-500 text-white hover:bg-blue-600'
                      } disabled:opacity-50`}
                    >
                      {followLoading ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mx-auto" />
                      ) : isFollowing ? (
                        'Following'
                      ) : (
                        'Follow'
                      )}
                    </button>
                    <button className="px-4 py-1.5 bg-gray-100 text-gray-900 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Bio Section */}
          <div className="mt-4">
            <div className="font-semibold text-gray-900">{externalProfile.full_name || externalProfile.username}</div>
            {externalProfile.bio && (
              <div className="text-gray-900 mt-1 whitespace-pre-line">
                {externalProfile.bio}
                {/* Debug info - remove in production */}
                <div className="text-xs text-gray-400 mt-2">
                  Bio length: {externalProfile.bio.length} characters
                </div>
              </div>
            )}
            {!externalProfile.bio && (
              <div className="text-gray-500 mt-1 italic">No bio available</div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-t border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'posts'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <Grid className="w-4 h-4 mx-auto mb-1" />
              POSTS
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'saved'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <Bookmark className="w-4 h-4 mx-auto mb-1" />
              SAVED
            </button>
            <button
              onClick={() => setActiveTab('liked')}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'liked'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <Heart className="w-4 h-4 mx-auto mb-1" />
              LIKED
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-4">
          {activeTab === 'posts' && (
            <div className="text-center py-8 text-gray-500">
              <Grid className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No posts yet</p>
            </div>
          )}
          {activeTab === 'saved' && (
            <div className="text-center py-8 text-gray-500">
              <Bookmark className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No saved posts</p>
            </div>
          )}
          {activeTab === 'liked' && (
            <div className="text-center py-8 text-gray-500">
              <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No liked posts</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Edit profile form (for own profile)
  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsEditing(false)}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors duration-200"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
          <h1 className="font-semibold text-gray-900">Edit Profile</h1>
        </div>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="text-blue-500 font-medium hover:text-blue-600 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Done'}
        </button>
      </div>

      {/* Edit Form */}
      <div className="p-4 space-y-6">
        {/* Avatar */}
        <div className="text-center">
          <div className="relative inline-block">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover border border-gray-200"
              />
            ) : (
              <div className="w-20 h-20 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full flex items-center justify-center">
                <User className="w-10 h-10 text-white" />
              </div>
            )}
            <button
              type="button"
              onClick={handleImageUpload}
              className="absolute bottom-0 right-0 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white hover:bg-blue-600 transition-all duration-200"
            >
              <Camera className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Avatar Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Profile Picture
          </label>
          
          <div className="flex bg-gray-100 rounded-lg p-1 mb-3">
            <button
              type="button"
              onClick={() => setAvatarMode('upload')}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                avatarMode === 'upload'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload</span>
            </button>
            <button
              type="button"
              onClick={() => setAvatarMode('url')}
              className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                avatarMode === 'url'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Link className="w-4 h-4" />
              <span>URL</span>
            </button>
          </div>

          {avatarMode === 'upload' ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleImageUpload}
                className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center space-x-2 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200"
              >
                <Upload className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-gray-500">Choose from device</span>
              </button>
            </>
          ) : (
            <div className="relative">
              <Link className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                placeholder="https://example.com/your-photo.jpg"
              />
            </div>
          )}
        </div>

        {/* Full Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Name
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
            placeholder="Enter your full name"
            maxLength={100}
          />
        </div>

        {/* Username */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Username
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">@</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full pl-8 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              placeholder="username"
              maxLength={20}
            />
          </div>
        </div>

        {/* Bio */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all duration-200"
            placeholder="Write a bio..."
            rows={3}
            maxLength={200}
          />
          <div className="text-right text-sm text-gray-500 mt-1">
            {bio.length}/200
          </div>
        </div>
      </div>
    </div>
  )
} 