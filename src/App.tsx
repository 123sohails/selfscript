import React, { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { SearchProvider } from './contexts/SearchContext'
import { NotificationProvider } from './contexts/NotificationContext'
import Header from './components/Header'
import StoryFeed from './components/StoryFeed'
import CreateStoryModal from './components/CreateStoryModal'
import Sidebar from './components/Sidebar'
import AuthModal from './components/AuthModal'
import ProfileModal from './components/ProfileModal'
import LandingPage from './components/LandingPage'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

function AppContent() {
  const { user, loading, isGuest } = useAuth()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [refreshFeed, setRefreshFeed] = useState(0)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Debug info - only show in development
  const showDebugInfo = import.meta.env.DEV;

  if (showDebugInfo) {
    console.log('AppContent Debug:', {
      user,
      isGuest,
      loading,
      shouldShowLanding: !user && !isGuest && !loading,
      currentPath: window.location.pathname
    });
  }

  if (loading) {
    if (showDebugInfo) {
      console.log('AppContent: Loading spinner shown');
    }
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-200">
        <div className="text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 border-4 border-pink-200 dark:border-pink-800 rounded-full animate-pulse"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 mx-auto animate-pulse"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24 mx-auto animate-pulse"></div>
          </div>
        </div>
      </div>
    )
  }

  // Debug log before rendering AuthModal
  console.log('AuthModal state:', { isAuthModalOpen, authMode });

  return (
    <>
      <Routes>
        {/* Landing page for non-authenticated users */}
        <Route 
          path="/" 
          element={
            !user && !isGuest ? (
              <LandingPage onAuthClick={(mode) => { setAuthMode(mode); setIsAuthModalOpen(true); }} />
            ) : (
              <Navigate to="/app" replace />
            )
          } 
        />
        {/* Main app for authenticated users */}
        <Route 
          path="/app" 
          element={
            (() => {
              if (showDebugInfo) {
                console.log('[ROUTE /app] user:', user, 'type:', typeof user, '| isGuest:', isGuest, 'type:', typeof isGuest, '| path:', window.location.pathname);
              }
              if (user !== null || isGuest === true) {
                if (showDebugInfo) {
                  console.log('Rendering Main App: user or guest present', { user, isGuest });
                }
                return (
                  <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
                    <Header 
                      onCreateStory={() => setIsCreateModalOpen(true)}
                      onAuthClick={() => setIsAuthModalOpen(true)}
                      onProfileClick={() => setIsProfileModalOpen(true)}
                      onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                    />

                    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8">
                      <div className="flex gap-6 lg:gap-8">
                        {/* Main Content */}
                        <div className="flex-1 max-w-2xl">
                          <StoryFeed key={refreshFeed} />
                        </div>

                        {/* Desktop Sidebar */}
                        <div className="hidden lg:block">
                          <Sidebar />
                        </div>
                      </div>
                    </div>

                    {/* Mobile Sidebar Overlay */}
                    {isSidebarOpen && (
                      <div 
                        className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                        onClick={() => setIsSidebarOpen(false)}
                      />
                    )}

                    {/* Mobile Sidebar */}
                    <div 
                      className={`fixed bottom-0 right-0 h-96 bg-white dark:bg-gray-900 z-50 w-80 transform transition-transform duration-300 lg:hidden rounded-tl-xl shadow-2xl overflow-y-auto ${
                        isSidebarOpen ? 'translate-y-0' : 'translate-y-full'
                      }`}
                    >
                      <Sidebar />
                    </div>

                    {/* Mobile Floating Action Button (FAB) */}
                    <button
                      onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                      className="lg:hidden fixed bottom-6 right-6 w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 z-50 flex items-center justify-center"
                      aria-label="Toggle sidebar"
                    >
                      {isSidebarOpen ? (
                        <X className="w-5 h-5" />
                      ) : (
                        <Menu className="w-5 h-5" />
                      )}
                    </button>

                    <CreateStoryModal
                      isOpen={isCreateModalOpen}
                      onClose={() => setIsCreateModalOpen(false)}
                      onStoryCreated={() => {
                        setRefreshFeed(prev => prev + 1)
                        setIsCreateModalOpen(false)
                      }}
                    />

                    <ProfileModal
                      isOpen={isProfileModalOpen}
                      onClose={() => setIsProfileModalOpen(false)}
                    />
                  </div>
                );
              } else {
                if (showDebugInfo) {
                  console.log('Redirecting to / from /app because no user or guest', { user, isGuest });
                }
                return <Navigate to="/" replace />;
              }
            })()
          } 
        />
        {/* Individual story page for shared links */}
        <Route 
          path="/story/:storyId" 
          element={
            !user && !isGuest ? (
              <LandingPage onAuthClick={() => setIsAuthModalOpen(true)} />
            ) : (
              <Navigate to="/app" replace />
            )
          } 
        />
        {/* Test route to force landing page - Only in development */}
        {showDebugInfo && (
          <Route 
            path="/test-landing" 
            element={<LandingPage onAuthClick={() => setIsAuthModalOpen(true)} />} 
          />
        )}
        {/* Redirect any other routes to landing page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global Modals - Available on all routes */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authMode}
      />
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SearchProvider>
          <NotificationProvider>
            <AppContent />
          </NotificationProvider>
        </SearchProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}