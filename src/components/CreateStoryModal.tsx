import React, { useState, useRef } from 'react'
import { X, Upload, Smile, Heart, WashingMachine as ThinkingFace, HandHeart, Scaling as Seedling, FileMusic as Muscle, Link } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNotifications } from '../contexts/NotificationContext'
import { supabase, retryRequest } from '../lib/supabase'

interface CreateStoryModalProps {
  isOpen: boolean
  onClose: () => void
  onStoryCreated: () => void
}

const emotions = [
  { key: 'joy', label: 'Joy', icon: Smile, color: 'from-yellow-400 to-orange-500' },
  { key: 'reflection', label: 'Reflection', icon: ThinkingFace, color: 'from-purple-400 to-indigo-500' },
  { key: 'support', label: 'Support', icon: HandHeart, color: 'from-green-400 to-teal-500' },
  { key: 'gratitude', label: 'Gratitude', icon: Heart, color: 'from-pink-400 to-rose-500' },
  { key: 'growth', label: 'Growth', icon: Seedling, color: 'from-blue-400 to-cyan-500' },
  { key: 'challenge', label: 'Challenge', icon: Muscle, color: 'from-red-400 to-pink-500' },
  { key: 'life_experience', label: 'Life Experience', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Life Experience">🌟</span>, color: 'from-purple-500 to-indigo-600' },
  { key: 'happy_moment', label: 'Happy Moment', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Happy Moment">🎉</span>, color: 'from-yellow-300 to-orange-400' },
  { key: 'struggle', label: 'Struggle', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Struggle">💪</span>, color: 'from-red-500 to-orange-500' },
  { key: 'plans', label: 'Plans', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Plans">🗓️</span>, color: 'from-indigo-400 to-blue-500' },
  { key: 'love', label: 'Love', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Love">❤️</span>, color: 'from-red-400 to-pink-400' },
  { key: 'sadness', label: 'Sadness', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Sadness">😢</span>, color: 'from-blue-300 to-blue-600' },
  { key: 'anger', label: 'Anger', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Anger">😠</span>, color: 'from-red-600 to-yellow-500' },
  { key: 'surprise', label: 'Surprise', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Surprise">😲</span>, color: 'from-yellow-300 to-orange-400' },
  { key: 'hope', label: 'Hope', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Hope">🌈</span>, color: 'from-green-300 to-blue-400' },
  { key: 'peace', label: 'Peace', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Peace">🕊️</span>, color: 'from-gray-300 to-blue-200' },
  { key: 'fear', label: 'Fear', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Fear">😨</span>, color: 'from-gray-600 to-black' },
  { key: 'confusion', label: 'Confusion', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Confusion">😕</span>, color: 'from-yellow-200 to-gray-400' },
  { key: 'pride', label: 'Pride', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Pride">🏅</span>, color: 'from-yellow-400 to-orange-300' },
  { key: 'relief', label: 'Relief', icon: () => <span style={{fontSize:'1.5rem'}} role="img" aria-label="Relief">😌</span>, color: 'from-green-200 to-blue-200' },
]

export default function CreateStoryModal({ isOpen, onClose, onStoryCreated }: CreateStoryModalProps) {
  const { user, isGuest, loading: authLoading } = useAuth()
  const { showSuccess, showError } = useNotifications()
  const [content, setContent] = useState('')
  const [selectedEmotion, setSelectedEmotion] = useState('')
  const [image, setImage] = useState<string>('')
  const [imageUrl, setImageUrl] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload')
  const [title, setTitle] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (authLoading) {
      showError('Please wait while we verify your authentication...');
      return;
    }
    if (!user || isGuest) return
    
    if (!title.trim() || !content.trim() || !selectedEmotion) {
      showError('Please fill in all required fields')
      return
    }

    setLoading(true)

    try {
      const finalImageUrl = imageMode === 'url' ? imageUrl.trim() : image
      
      const { error: insertError } = await supabase
        .from('stories')
        .insert({
          user_id: user.id,
          title: title.trim(),
          content: content.trim(),
          image_url: finalImageUrl || null,
          emotion: selectedEmotion
        })

      if (insertError) throw insertError

      // Reset form
      setTitle('')
      setContent('')
      setSelectedEmotion('')
      setImage('')
      setImageUrl('')
      onClose()
      onStoryCreated()
    } catch (err: unknown) {
      const error = err as { message: string };
      showError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showError('Image size must be less than 5MB')
        return
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        showError('Please select a valid image file')
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setImage(result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleImageUpload = () => {
    fileInputRef.current?.click()
  }

  if (!user || isGuest || authLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-4">
            {authLoading ? 'Verifying Authentication...' : 'Sign In Required'}
          </h3>
          <p className="text-gray-600 mb-6">
            {authLoading 
              ? 'Please wait while we verify your authentication status.' 
              : 'You need to sign in to share your story with the community.'
            }
          </p>
          <button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white py-3 rounded-xl hover:from-pink-600 hover:to-rose-600 transition-all duration-200"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Share Your Story</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors duration-200"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200"
                placeholder="Enter a title for your story"
                required
                maxLength={100}
              />
            </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What's your story? *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full h-32 p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none transition-all duration-200"
                placeholder="Share your thoughts, feelings, experiences, or ask for advice... Every story matters!"
                required
              />
            </div>

            {/* Emotion Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                How are you feeling? *
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {emotions.map((emotion) => {
                  const IconComponent = emotion.icon
                  return (
                    <button
                      key={emotion.key}
                      type="button"
                      onClick={() => setSelectedEmotion(emotion.key)}
                      className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                        selectedEmotion === emotion.key
                          ? `border-transparent bg-gradient-to-r ${emotion.color} text-white shadow-lg transform scale-105`
                          : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                      }`}
                    >
                      <div className="flex flex-col items-center space-y-1">
                        <IconComponent className="w-6 h-6" />
                        <span className="text-sm font-medium">{emotion.label}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add an image (optional)
              </label>
              
              {/* Image Mode Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1 mb-3">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                    imageMode === 'upload'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload from Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                    imageMode === 'url'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Link className="w-4 h-4" />
                  <span>URL</span>
                </button>
              </div>

              {imageMode === 'upload' ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {image ? (
                    <div className="relative">
                      <img
                        src={image}
                        alt="Upload preview"
                        className="w-full h-48 object-cover rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="absolute top-2 right-2 w-8 h-8 bg-black bg-opacity-50 rounded-full flex items-center justify-center text-white hover:bg-opacity-70 transition-all duration-200"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleImageUpload}
                      className="w-full h-32 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center space-y-2 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200"
                    >
                      <Upload className="w-8 h-8 text-gray-400" />
                      <span className="text-sm text-gray-500">Click to upload from your device</span>
                      <span className="text-xs text-gray-400">Supports JPG, PNG, GIF (max 5MB)</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <Link className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all duration-200"
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                  {imageUrl && (
                    <div className="relative">
                      <img
                        src={imageUrl}
                        alt="URL preview"
                        className="w-full h-48 object-cover rounded-xl"
                        onError={() => setImageUrl('')}
                      />
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="absolute top-2 right-2 w-8 h-8 bg-black bg-opacity-50 rounded-full flex items-center justify-center text-white hover:bg-opacity-70 transition-all duration-200"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
              
              <p className="text-xs text-gray-500 mt-2">
                Images can help tell your story, but they're completely optional. Your words are what matter most.
              </p>
            </div>
          </form>
        </div>

        {/* Fixed Footer with Actions */}
        <div className="flex items-center justify-end space-x-3 p-4 sm:p-6 border-t border-gray-100 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-full transition-colors duration-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !title.trim() || !content.trim() || !selectedEmotion}
            className="px-8 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full hover:from-pink-600 hover:to-rose-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 flex items-center space-x-2"
          >
            {loading && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            <span>Share Story</span>
          </button>
        </div>
      </div>
    </div>
  )
}