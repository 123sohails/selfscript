import React, { useState, useEffect } from 'react'
import { TrendingUp, Users, Heart, Star, Linkedin, ExternalLink, Building2, MapPin, Calendar, Users2 } from 'lucide-react'
import { supabase, retryRequest } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface TrendingTopic {
  emotion: string
  count: number
  color: string
}

interface FeaturedWriter {
  id: string
  username: string
  full_name: string | null
  followers_count: number
  stories_count: number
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

const TrendingTopicSkeleton = () => (
  <div className="flex items-center space-x-3 animate-pulse">
    <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-lg"></div>
    <div className="flex-1">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20 mb-1"></div>
      <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-16"></div>
    </div>
  </div>
);

const FeaturedWriterSkeleton = () => (
  <div className="flex items-center space-x-3 animate-pulse">
    <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
    <div className="flex-1">
      <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24 mb-1"></div>
      <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-20"></div>
    </div>
  </div>
);

interface SidebarProps {
  className?: string
}

export default function Sidebar({ className = '' }: SidebarProps) {
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([])
  const [featuredWriters, setFeaturedWriters] = useState<FeaturedWriter[]>([])
  const [loading, setLoading] = useState(true)
  const { loading: authLoading } = useAuth()

  useEffect(() => {
    if (authLoading) return; // Wait for authentication to complete

    const fetchData = async () => {
      setLoading(true);
      try {
        // Use Promise.allSettled to prevent one failure from blocking the other
        const [trendingResult, writersResult] = await Promise.allSettled([
          fetchTrendingTopics(),
          fetchFeaturedWriters()
        ])

        if (trendingResult.status === 'rejected') {
          console.error('Failed to fetch trending topics:', trendingResult.reason)
        }

        if (writersResult.status === 'rejected') {
          console.error('Failed to fetch featured writers:', writersResult.reason)
        }
      } catch (error) {
        console.error('Error fetching sidebar data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [authLoading])

  const fetchTrendingTopics = async () => {
    try {
      const { data, error } = await retryRequest(
        async () => supabase
          .from('stories')
          .select('emotion')
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
          .limit(100), // Limit to prevent large queries
        2,
        1000
      )

      if (error) throw error

      // Count emotions
      const emotionCounts: { [key: string]: number } = {}
      data?.forEach(story => {
        emotionCounts[story.emotion] = (emotionCounts[story.emotion] || 0) + 1
      })

      // Convert to array and sort
      const trending = Object.entries(emotionCounts)
        .map(([emotion, count]) => ({
          emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
          count,
          color: emotionColors[emotion as keyof typeof emotionColors] || 'from-gray-400 to-gray-500'
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

      setTrendingTopics(trending)
    } catch (error) {
      console.error('Error fetching trending topics:', error)
      setTrendingTopics([])
    }
  }

  const fetchFeaturedWriters = async () => {
    try {
      // Simplified approach: Get recent stories with user info in one query
      const { data: storiesData, error: storiesError } = await retryRequest(
        async () => supabase
          .from('stories')
          .select(`
            user_id,
            profiles!inner(id, username, full_name)
          `)
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
          .limit(50), // Limit to prevent large queries
        2,
        1000
      )

      if (storiesError) throw storiesError

      if (storiesData && storiesData.length > 0) {
        // Count stories per user
        const userStoryCounts: { [key: string]: number } = {}
        const userProfiles: { [key: string]: any } = {}
        
        storiesData.forEach(story => {
          const userId = story.user_id
          userStoryCounts[userId] = (userStoryCounts[userId] || 0) + 1
          if (!userProfiles[userId]) {
            userProfiles[userId] = story.profiles
          }
        })

        // Get top 3 users by story count
        const topUsers = Object.entries(userStoryCounts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([userId]) => ({
            id: userId,
            username: userProfiles[userId]?.username || 'Unknown',
            full_name: userProfiles[userId]?.full_name,
            stories_count: userStoryCounts[userId],
            followers_count: 0 // We'll skip follower count for performance
          }))

        setFeaturedWriters(topUsers)
      } else {
        setFeaturedWriters([])
      }
    } catch (error) {
      console.error('Error fetching featured writers:', error)
      setFeaturedWriters([])
    }
  }

  return (
    <div className={`w-80 p-6 space-y-8 ${className}`}>
      {/* Logo */}
      <div className="flex justify-center py-4">
        <img src="/WhatsApp Image 2025-05-19 at 20.45.40_47209636.jpg" alt="Logo" className="h-12 w-auto" />
      </div>

      {/* Company Info */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-5 border border-blue-100 dark:border-blue-800">
        <div className="flex items-center space-x-2 mb-3">
          <Building2 className="w-4 h-4 text-blue-600" />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">About Self Script</h3>
        </div>
        <p className="text-gray-600 dark:text-gray-400 text-xs leading-relaxed">
          A team of college students creating meaningful digital solutions for mental health and self-expression.
        </p>
      </div>

      {/* Voices from the Past */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-3">
          <span className="text-2xl">📜</span>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Voices from the Past</h3>
        </div>
        <p className="text-gray-600 dark:text-gray-400 text-xs leading-relaxed mb-4">
          Discover forgotten journals, lost letters, and hidden stories from history. A unique platform where historical narratives come to life through digital storytelling and archival exploration.
        </p>
        <div className="space-y-2 mb-4 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
            <span>Historical Archives</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
            <span>Digital Storytelling</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-red-500 rounded-full"></span>
            <span>Cultural Heritage</span>
          </div>
        </div>
        <a
          href="https://voices-fromthe-past.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center space-x-2 bg-gradient-to-r from-green-400 to-blue-500 text-white px-4 py-2.5 rounded-lg font-medium hover:from-green-500 hover:to-blue-600 transition-all duration-200 shadow-sm hover:shadow-md text-sm w-full"
        >
          <span>Explore Voices</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* Trending Topics */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <TrendingUp className="w-4 h-4 text-orange-500" />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Trending This Week</h3>
        </div>
        <div className="space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <TrendingTopicSkeleton key={i} />
            ))
          ) : trendingTopics.length > 0 ? (
            trendingTopics.slice(0, 4).map((topic, index) => (
              <div key={topic.emotion} className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className={`w-7 h-7 bg-gradient-to-r ${topic.color} rounded-lg flex items-center justify-center text-white text-xs font-bold`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100 text-sm group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors duration-200">
                      {topic.emotion}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{topic.count} stories</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-3">No trending topics yet</p>
          )}
        </div>
      </div>

      {/* Featured Writers */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-4">
          <Star className="w-4 h-4 text-yellow-500" />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Active Writers</h3>
        </div>
        <div className="space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <FeaturedWriterSkeleton key={i} />
            ))
          ) : featuredWriters.length > 0 ? (
            featuredWriters.slice(0, 3).map((writer) => (
              <div key={writer.id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-500 rounded-full flex items-center justify-center">
                    <Users className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                      {writer.full_name || writer.username}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{writer.stories_count} stories</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-3">No active writers yet</p>
          )}
        </div>
      </div>

      {/* Community Guidelines */}
      <div className="bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 rounded-xl p-5 border border-pink-100 dark:border-pink-800">
        <div className="flex items-center space-x-2 mb-3">
          <Heart className="w-4 h-4 text-pink-500" />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Community Guidelines</h3>
        </div>
        <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
          <li className="flex items-start space-x-2">
            <span className="text-pink-500">•</span>
            <span>Be kind and supportive</span>
          </li>
          <li className="flex items-start space-x-2">
            <span className="text-pink-500">•</span>
            <span>Share authentic experiences</span>
          </li>
          <li className="flex items-start space-x-2">
            <span className="text-pink-500">•</span>
            <span>Respect privacy</span>
          </li>
        </ul>
      </div>

      {/* LinkedIn Link */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex items-center space-x-2 mb-3">
          <Linkedin className="w-4 h-4 text-blue-600" />
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">Connect With Us</h3>
        </div>
        <p className="text-gray-600 dark:text-gray-400 text-xs leading-relaxed mb-4">
          Join our growing community of mental health advocates, storytellers, and digital innovators. Get updates on new features, community stories, and mental wellness resources.
        </p>
        <div className="space-y-2 mb-4 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <span>Mental Health Technology</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
            <span>Digital Storytelling</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
            <span>Community Building</span>
          </div>
        </div>
        <a
          href="https://www.linkedin.com/company/self-script"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-sm hover:shadow-md text-sm w-full"
        >
          <Linkedin className="w-4 h-4" />
          <span>Follow Company Page</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* External Links */}
      <div className="space-y-3">
        {/* (Remove Voices from the Past section from here) */}
      </div>
    </div>
  )
}