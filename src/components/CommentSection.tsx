import React, { useState, useEffect, useCallback } from 'react'
import { Send, User } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

interface Comment {
  id: string
  content: string
  created_at: string
  profiles: {
    username: string
    full_name: string | null
    avatar_url: string | null
  }
}

interface CommentSectionProps {
  storyId: string
  onCommentAdded: () => void
}

export default function CommentSection({ storyId, onCommentAdded }: CommentSectionProps) {
  const { user, isGuest, profile, loading: authLoading } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchComments = useCallback(async () => {
    console.log('Fetching comments for story:', storyId);
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          created_at,
          profiles (
            username,
            full_name,
            avatar_url
          )
        `)
        .eq('story_id', storyId)
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Error fetching comments:', error);
        throw error;
      }
      
      console.log('Comments fetched successfully:', data?.length || 0, 'comments');
      setComments(data?.map((comment) => ({
        ...comment,
        profiles: Array.isArray(comment.profiles) ? comment.profiles[0] : comment.profiles,
      })) as Comment[] || [])
    } catch (error) {
      console.error('Error fetching comments:', error)
    }
  }, [storyId])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Comment submission attempted', { user: !!user, isGuest, authLoading, storyId, commentLength: newComment.trim().length });
    
    if (authLoading) {
      console.log('Auth still loading, please wait...');
      return;
    }
    
    if (!user || isGuest) {
      console.error('User not authenticated or in guest mode')
      return
    }
    
    if (!newComment.trim()) {
      console.error('Comment is empty')
      return
    }

    setLoading(true)
    try {
      console.log('Inserting comment into database...');
      const { error } = await supabase
        .from('comments')
        .insert({
          user_id: user.id,
          story_id: storyId,
          content: newComment.trim()
        })

      if (error) {
        console.error('Supabase error:', error)
        throw error
      }

      console.log('Comment added successfully');
      setNewComment('')
      fetchComments()
      onCommentAdded()
    } catch (error) {
      console.error('Error adding comment:', error)
      // You can add a notification system here to show error to user
    } finally {
      setLoading(false)
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    return `${Math.floor(diffInSeconds / 86400)}d ago`
  }

  return (
    <div className="border-t border-gray-100 bg-gray-50">
      {/* Comments List */}
      <div className="max-h-64 overflow-y-auto">
        {comments.map((comment) => (
          <div key={comment.id} className="p-4 border-b border-gray-100 last:border-b-0">
            <div className="flex items-start space-x-3">
              {comment.profiles.avatar_url ? (
                <img
                  src={comment.profiles.avatar_url}
                  alt={`${comment.profiles.full_name || comment.profiles.username}'s avatar`}
                  className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-8 h-8 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-medium text-sm text-gray-900">
                    {comment.profiles.full_name || comment.profiles.username}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatTimeAgo(comment.created_at)}
                  </span>
                </div>
                <p className="text-sm text-gray-700 break-words">{comment.content}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Comment Form */}
      {user && !isGuest && !authLoading ? (
        <form onSubmit={handleSubmit} className="p-4">
          <div className="flex items-center space-x-3">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={`${profile.full_name || profile.username}'s avatar`}
                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-white" />
              </div>
            )}
            <div className="flex-1 flex items-center space-x-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-full focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 text-sm"
                maxLength={500}
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !newComment.trim()}
                className="w-8 h-8 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full flex items-center justify-center hover:from-pink-600 hover:to-rose-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                title={loading ? "Posting comment..." : "Post comment"}
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
          {loading && (
            <div className="mt-2 text-xs text-gray-500 text-center">
              Posting comment...
            </div>
          )}
        </form>
      ) : (
        <div className="p-4 text-center">
          <p className="text-sm text-gray-500">
            {authLoading ? 'Verifying authentication...' : isGuest ? 'Sign in to comment' : 'Please sign in to comment'}
          </p>
          <button 
            onClick={() => {
              // You can add a callback to open auth modal here
              console.log('User needs to sign in to comment')
            }}
            className="mt-2 text-sm text-pink-600 hover:text-pink-700 font-medium underline"
          >
            Sign in now
          </button>
        </div>
      )}
    </div>
  )
}