import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Heart, MessageCircle, Share2, Users, Sparkles, ArrowRight, Star, Zap, Shield, Globe, Smartphone, Lock, Clock } from 'lucide-react';

interface LandingPageProps {
  onAuthClick: (mode: 'signin' | 'signup') => void;
}

export default function LandingPage({ onAuthClick }: LandingPageProps) {
  const navigate = useNavigate();
  const { clearGuestMode, signOut, user, isGuest } = useAuth();

  const handleGetStarted = () => {
    console.log('Get Started button clicked');
    onAuthClick('signup');
  };

  const handleSignIn = () => {
    console.log('Sign In button clicked');
    onAuthClick('signin');
  };

  const handleStartFresh = async () => {
    await signOut();
    clearGuestMode();
    window.location.reload();
  };

  // Debug info - only show in development
  const showDebugInfo = import.meta.env.DEV && (user || isGuest);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full opacity-10 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full opacity-10 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full opacity-5 animate-bounce"></div>
      </div>

      {/* Debug Info - Only in development */}
      {showDebugInfo && (
        <div className="bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 p-3 text-center relative z-10">
          <p className="text-yellow-800 dark:text-yellow-200 text-xs">
            <strong>Debug:</strong> You're {user ? 'signed in' : 'in guest mode'}. 
            <button 
              onClick={handleStartFresh}
              className="ml-2 underline hover:no-underline"
            >
              Start Fresh
            </button>
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-6 border-b border-white/20 backdrop-blur-md bg-white/80 dark:bg-gray-900/80 relative z-10">
        <div className="flex items-center space-x-2 sm:space-x-3">
          <div className="relative">
            <img 
              src="/WhatsApp Image 2025-05-19 at 20.45.40_47209636.jpg" 
              alt="Logo" 
              className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl shadow-lg ring-2 ring-white/50" 
            />
            <div className="absolute -top-1 -right-1 w-3 h-3 sm:w-4 sm:h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
          </div>
          <h1 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
            Self Script
          </h1>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-4">
          <button
            onClick={handleSignIn}
            className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-semibold text-xs sm:text-sm transition-colors duration-200"
          >
            Log In
          </button>
          <button
            onClick={handleGetStarted}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 py-1.5 sm:px-6 sm:py-2.5 rounded-xl font-semibold text-xs sm:text-sm hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            Sign Up
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          
          {/* Left Side - Content */}
          <div className="space-y-8 sm:space-y-10 order-2 lg:order-1">
            <div className="space-y-6 sm:space-y-8">
              {/* Badge */}
              <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border border-blue-200 dark:border-blue-700">
                <Star className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-500" />
                <span className="text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-300">Share your authentic story</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                <span className="bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 dark:from-white dark:via-blue-200 dark:to-purple-200 bg-clip-text text-transparent">
                  Share your story
                </span>
                <br />
                <span className="text-gray-700 dark:text-gray-300">
                  with the world
                </span>
            </h1>
              
              <p className="text-base sm:text-lg lg:text-xl text-gray-600 dark:text-gray-300 leading-relaxed max-w-lg">
                Connect with others through authentic storytelling. Share your experiences, 
                discover new perspectives, and build meaningful connections that last.
              </p>
            </div>

            {/* Enhanced Features */}
            <div className="space-y-4 sm:space-y-6">
              <div className="flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                  <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">Share Authentically</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Express your true self without fear</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">Connect Deeply</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Build meaningful relationships</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 bg-white/50 dark:bg-gray-800/50 rounded-xl backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                  <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">Grow Together</h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Learn and evolve with others</p>
                </div>
              </div>
            </div>

            {/* Enhanced CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                onClick={handleGetStarted}
                className="group bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:-translate-y-1 flex items-center justify-center space-x-2 text-sm sm:text-base"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={handleSignIn}
                className="border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-400 dark:hover:border-gray-500 transition-all duration-300 backdrop-blur-sm text-sm sm:text-base"
              >
                Log In
              </button>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 pt-4">
              <div className="flex items-center space-x-2">
                <Shield className="w-4 h-4 text-green-500" />
                <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Secure & Private</span>
              </div>
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Lightning Fast</span>
              </div>
            </div>
          </div>

          {/* Right Side - Enhanced Mockup */}
          <div className="relative order-1 lg:order-2">
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm mx-auto border border-white/20 backdrop-blur-sm relative">
              {/* Mock Story Card */}
              <div className="space-y-4 sm:space-y-6">
                {/* Header */}
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                      JS
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 sm:w-4 sm:h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base">Jane Smith</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">2 hours ago</p>
                  </div>
                </div>

                {/* Content */}
                <p className="text-gray-700 dark:text-gray-300 text-xs sm:text-sm leading-relaxed">
                  "Today I learned that vulnerability is strength. Sharing my struggles 
                  here has helped me connect with amazing people who understand what I'm going through. 
                  This community is truly special. 💙"
                </p>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 sm:pt-4 border-t border-gray-100 dark:border-gray-700">
                  <div className="flex items-center space-x-4 sm:space-x-6">
                    <button className="flex items-center space-x-1 sm:space-x-2 text-gray-500 hover:text-red-500 transition-colors group">
                      <Heart className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" />
                      <span className="text-xs sm:text-sm font-medium">24</span>
                    </button>
                    <button className="flex items-center space-x-1 sm:space-x-2 text-gray-500 hover:text-blue-500 transition-colors group">
                      <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" />
                      <span className="text-xs sm:text-sm font-medium">8</span>
                    </button>
                  </div>
                  <button className="text-gray-500 hover:text-green-500 transition-colors group">
                    <Share2 className="w-4 h-4 sm:w-5 sm:h-5 group-hover:scale-110 transition-transform" />
                  </button>
                </div>
              </div>
            </div>

            {/* Enhanced Floating Elements */}
            <div className="absolute -top-4 -right-4 sm:-top-6 sm:-right-6 w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full opacity-20 animate-pulse"></div>
            <div className="absolute -bottom-4 -left-4 sm:-bottom-6 sm:-left-6 w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full opacity-20 animate-pulse delay-1000"></div>
            <div className="absolute top-1/2 -right-6 sm:-right-8 w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full opacity-15 animate-bounce delay-500"></div>
          </div>
        </div>

        {/* App Features Section */}
        <div className="mt-16 sm:mt-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Everything you need to share your story
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base max-w-2xl mx-auto">
              Our web app provides all the tools you need to connect, share, and grow with others
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Web-Based Platform</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Access from any device with a modern web browser. No downloads required, works seamlessly across desktop, tablet, and mobile.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Smartphone className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Mobile Responsive</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Optimized for mobile devices with touch-friendly interface. Share stories on the go with our responsive design.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Lock className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Secure & Private</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Your privacy is our priority. Secure authentication, encrypted data, and control over your content sharing.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Real-Time Updates</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                See likes, comments, and new stories in real-time. Stay connected with instant notifications and live updates.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-blue-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Share2 className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Easy Sharing</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Share your stories with one click. Copy links, share on social media, or invite friends to join the community.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
              <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg mb-4">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Community Support</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Build meaningful connections through likes, comments, and follows. Support others and receive support in return.
              </p>
            </div>
            </div>
          </div>

        {/* How It Works Section */}
        <div className="mt-16 sm:mt-24 text-center">
          <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 sm:p-8 backdrop-blur-sm border border-white/20 dark:border-gray-700/50">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-6">
              How Self Script Works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
                  1
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Create Your Account</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Sign up in seconds with email or social login. Start sharing your story immediately.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
                  2
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Share Your Story</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Write and publish your experiences. Add photos, emotions, and personal insights.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto mb-4">
                  3
                </div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Connect & Grow</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Engage with others, build relationships, and grow together as a community.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Footer */}
      <footer className="border-t border-white/20 mt-16 sm:mt-20 py-8 sm:py-12 backdrop-blur-md bg-white/50 dark:bg-gray-900/50 relative z-10">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm">
            © 2025 Self Script. Share your story, connect with others, grow together.
          </p>
        </div>
      </footer>
    </div>
  );
} 