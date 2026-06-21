import React, { useState } from 'react'
import { PlusCircle, User, Search, LogOut, Menu, X, Settings, Moon, Sun, Filter, X as XIcon } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useSearch } from '../contexts/SearchContext'

interface HeaderProps {
  onCreateStory: () => void
  onAuthClick: () => void
  onProfileClick: () => void
  onToggleSidebar: () => void
}

const emotions = [
  { key: 'joy', label: 'Joy', emoji: '😊' },
  { key: 'reflection', label: 'Reflection', emoji: '🤔' },
  { key: 'support', label: 'Support', emoji: '🤗' },
  { key: 'gratitude', label: 'Gratitude', emoji: '🙏' },
  { key: 'growth', label: 'Growth', emoji: '🌱' },
  { key: 'challenge', label: 'Challenge', emoji: '💪' },
  { key: 'life_experience', label: 'Life Experience', emoji: '🌟' },
  { key: 'happy_moment', label: 'Happy Moment', emoji: '🎉' },
  { key: 'struggle', label: 'Struggle', emoji: '💪' },
  { key: 'plans', label: 'Plans', emoji: '🗓️' },
  { key: 'love', label: 'Love', emoji: '❤️' },
  { key: 'sadness', label: 'Sadness', emoji: '😢' },
  { key: 'anger', label: 'Anger', emoji: '😠' },
  { key: 'surprise', label: 'Surprise', emoji: '😲' },
  { key: 'hope', label: 'Hope', emoji: '🌈' },
  { key: 'peace', label: 'Peace', emoji: '🕊️' },
  { key: 'fear', label: 'Fear', emoji: '😨' },
  { key: 'confusion', label: 'Confusion', emoji: '😕' },
  { key: 'pride', label: 'Pride', emoji: '🏅' },
  { key: 'relief', label: 'Relief', emoji: '😌' }
]

export default function Header({ onCreateStory, onAuthClick, onProfileClick, onToggleSidebar }: HeaderProps) {
  const { user, signOut, isGuest, profile } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { searchQuery, selectedEmotions, setSearchQuery, setSelectedEmotions } = useSearch()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [showEmotionFilter, setShowEmotionFilter] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    setIsMenuOpen(false)
  }

  const toggleEmotion = (emotion: string) => {
    if (selectedEmotions.includes(emotion)) {
      setSelectedEmotions(selectedEmotions.filter((e: string) => e !== emotion))
    } else {
      setSelectedEmotions([...selectedEmotions, emotion])
    }
  }

  const removeEmotion = (emotion: string) => {
    setSelectedEmotions(selectedEmotions.filter((e: string) => e !== emotion))
  }

  const clearSearch = () => {
    setSearchQuery('')
    setSelectedEmotions([])
  }

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-100 dark:border-gray-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <img src="/WhatsApp Image 2025-05-19 at 20.45.40_47209636.jpg" alt="Logo" className="h-8 w-8 rounded-lg" />
            <h1 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 dark:from-gray-200 dark:to-gray-400 bg-clip-text text-transparent">
              Self Script
            </h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-4">
            {/* Search Section */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stories..."
                className="pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-full focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 w-56 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 text-sm"
              />
              
              {/* Emotion Filter Button */}
              <button
                onClick={() => setShowEmotionFilter(!showEmotionFilter)}
                className={`absolute right-2 top-1/2 transform -translate-y-1/2 p-1 rounded-full transition-all duration-200 ${
                  selectedEmotions.length > 0 
                    ? 'bg-pink-500 text-white' 
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
                title="Filter by emotions"
              >
                <Filter className="w-4 h-4" />
              </button>
            </div>

            {/* Selected Emotions Display */}
            {selectedEmotions.length > 0 && (
              <div className="flex items-center space-x-2">
                {selectedEmotions.slice(0, 2).map(emotion => {
                  const emotionData = emotions.find(e => e.key === emotion)
                  return (
                    <div
                      key={emotion}
                      className="flex items-center space-x-1 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 px-2 py-1 rounded-full text-xs"
                    >
                      <span>{emotionData?.emoji}</span>
                      <span>{emotionData?.label}</span>
                      <button
                        onClick={() => removeEmotion(emotion)}
                        className="ml-1 hover:text-pink-900 dark:hover:text-pink-100"
                      >
                        <XIcon className="w-3 h-3" />
                      </button>
                    </div>
                  )
                })}
                {selectedEmotions.length > 2 && (
                  <span className="text-xs text-gray-500">+{selectedEmotions.length - 2}</span>
                )}
                <button
                  onClick={clearSearch}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 text-xs"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-yellow-500" />
              ) : (
                <Moon className="w-4 h-4 text-gray-600" />
              )}
            </button>

            {/* View Landing Page Button - Only in development */}
            {import.meta.env.DEV && (
              <button
                onClick={() => window.location.href = '/'}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                title="View Landing Page"
              >
                <span className="text-xs font-bold text-gray-600 dark:text-gray-400">🏠</span>
              </button>
            )}

            {/* Test Landing Page Button - Only in development */}
            {import.meta.env.DEV && (
              <button
                onClick={() => window.location.href = '/test-landing'}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
                title="Test Landing Page (Forced)"
              >
                <span className="text-xs font-bold text-gray-600 dark:text-gray-400">🎯</span>
              </button>
            )}
            
            {(user || isGuest) && (
              <button
                onClick={onCreateStory}
                className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-2 rounded-full flex items-center space-x-2 hover:from-pink-600 hover:to-rose-600 transition-all duration-200 shadow-sm hover:shadow-md text-sm"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Share Story</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center space-x-3">
                <button
                  onClick={onProfileClick}
                  className="flex items-center space-x-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full p-2 transition-colors duration-200"
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Profile"
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-cyan-500 rounded-full flex items-center justify-center text-white">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden xl:block">
                    {profile?.full_name || profile?.username || 'Profile'}
                  </span>
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors duration-200 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden xl:block">Sign Out</span>
                </button>
              </div>
            ) : isGuest ? (
              <div className="flex items-center space-x-3">
                <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full text-sm">
                  Guest
                </div>
                <button
                  onClick={onAuthClick}
                  className="text-pink-600 hover:text-pink-700 font-medium transition-colors duration-200"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <button
                onClick={onAuthClick}
                className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-2 rounded-full hover:from-pink-600 hover:to-rose-600 transition-all duration-200 shadow-sm hover:shadow-md text-sm"
              >
                Sign In
              </button>
            )}

            {/* Voices from the Past Link */}
            <a
              href="https://voices-fromthe-past.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-400 to-blue-500 text-white font-medium hover:from-green-500 hover:to-blue-600 transition-all duration-200 shadow-sm hover:shadow-md text-sm"
              title="Voices from the Past"
            >
              <span className="text-lg">📜</span>
              <span>Voices from the Past</span>
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200"
          >
            {isMenuOpen ? <X className="w-5 h-5 text-gray-700 dark:text-gray-300" /> : <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 border-t border-gray-100 dark:border-gray-800 pt-4">
            <div className="space-y-4">
              {/* Voices from the Past Link (Mobile) */}
              <a
                href="https://voices-fromthe-past.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-400 to-blue-500 text-white font-medium hover:from-green-500 hover:to-blue-600 transition-all duration-200 shadow-sm hover:shadow-md text-sm w-full justify-center"
                title="Voices from the Past"
              >
                <span className="text-lg">📜</span>
                <span>Voices from the Past</span>
              </a>

              {/* Mobile Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stories..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 rounded-full focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 text-sm"
                />
              </div>

              {/* Mobile Actions */}
              <div className="flex items-center justify-between">
                <button
                  onClick={toggleTheme}
                  className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors duration-200"
                >
                  {isDark ? (
                    <>
                      <Sun className="w-4 h-4" />
                      <span className="text-sm">Light Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4" />
                      <span className="text-sm">Dark Mode</span>
                    </>
                  )}
                </button>

                {(user || isGuest) && (
                  <button
                    onClick={onCreateStory}
                    className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-2 rounded-full flex items-center space-x-2 hover:from-pink-600 hover:to-rose-600 transition-all duration-200 shadow-sm text-sm"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Share Story</span>
                  </button>
                )}
              </div>

              {/* Mobile User Actions */}
              {user ? (
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={onProfileClick}
                    className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors duration-200"
                  >
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt="Profile"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-cyan-500 rounded-full flex items-center justify-center text-white">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <span className="text-sm font-medium">
                      {profile?.full_name || profile?.username || 'Profile'}
                    </span>
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors duration-200"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="text-sm">Sign Out</span>
                  </button>
                </div>
              ) : isGuest ? (
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full text-sm">
                    Guest Mode
                  </div>
                  <button
                    onClick={onAuthClick}
                    className="text-pink-600 hover:text-pink-700 font-medium transition-colors duration-200 text-sm"
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={onAuthClick}
                    className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white px-4 py-2 rounded-full hover:from-pink-600 hover:to-rose-600 transition-all duration-200 shadow-sm text-sm"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Emotion Filter Dropdown */}
        {showEmotionFilter && (
          <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-50 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900 dark:text-gray-100 text-sm">Filter by Emotions</h3>
              <button
                onClick={() => setShowEmotionFilter(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {emotions.map(emotion => (
                <button
                  key={emotion.key}
                  onClick={() => toggleEmotion(emotion.key)}
                  className={`flex items-center space-x-2 p-2 rounded-lg text-sm transition-all duration-200 ${
                    selectedEmotions.includes(emotion.key)
                      ? 'bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300'
                      : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <span>{emotion.emoji}</span>
                  <span>{emotion.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}