import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'

export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  duration?: number
  persistent?: boolean
}

interface NotificationContextType {
  notifications: Notification[]
  showNotification: (notification: Omit<Notification, 'id'>) => void
  showSuccess: (title: string, message?: string, duration?: number) => void
  showError: (title: string, message?: string, duration?: number) => void
  showWarning: (title: string, message?: string, duration?: number) => void
  showInfo: (title: string, message?: string, duration?: number) => void
  removeNotification: (id: string) => void
  clearAllNotifications: () => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

interface NotificationProviderProps {
  children: ReactNode
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const showNotification = useCallback((notification: Omit<Notification, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9)
    const newNotification: Notification = {
      ...notification,
      id,
      duration: notification.duration ?? 5000,
      persistent: notification.persistent ?? false
    }

    setNotifications(prev => [...prev, newNotification])

    // Auto-remove notification after duration (unless persistent)
    if (!newNotification.persistent && (newNotification.duration || 0) > 0) {
      setTimeout(() => {
        removeNotification(id)
      }, newNotification.duration || 5000)
    }
  }, [])

  const showSuccess = useCallback((title: string, message?: string, duration?: number) => {
    showNotification({
      type: 'success',
      title,
      message: message || '',
      duration
    })
  }, [showNotification])

  const showError = useCallback((title: string, message?: string, duration?: number) => {
    showNotification({
      type: 'error',
      title,
      message: message || '',
      duration
    })
  }, [showNotification])

  const showWarning = useCallback((title: string, message?: string, duration?: number) => {
    showNotification({
      type: 'warning',
      title,
      message: message || '',
      duration
    })
  }, [showNotification])

  const showInfo = useCallback((title: string, message?: string, duration?: number) => {
    showNotification({
      type: 'info',
      title,
      message: message || '',
      duration
    })
  }, [showNotification])

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
  }, [])

  const clearAllNotifications = useCallback(() => {
    setNotifications([])
  }, [])

  const value: NotificationContextType = {
    notifications,
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    removeNotification,
    clearAllNotifications
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationContainer />
    </NotificationContext.Provider>
  )
}

const NotificationContainer: React.FC = () => {
  const { notifications, removeNotification } = useNotifications()

  const getNotificationStyles = (type: NotificationType) => {
    const baseStyles = "flex items-start space-x-3 p-4 rounded-xl shadow-lg border-l-4 transform transition-all duration-300 ease-in-out"
    
    switch (type) {
      case 'success':
        return `${baseStyles} bg-green-50 dark:bg-green-900/20 border-green-500 text-green-800 dark:text-green-200`
      case 'error':
        return `${baseStyles} bg-red-50 dark:bg-red-900/20 border-red-500 text-red-800 dark:text-red-200`
      case 'warning':
        return `${baseStyles} bg-yellow-50 dark:bg-yellow-900/20 border-yellow-500 text-yellow-800 dark:text-yellow-200`
      case 'info':
        return `${baseStyles} bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-800 dark:text-blue-200`
      default:
        return `${baseStyles} bg-gray-50 dark:bg-gray-900/20 border-gray-500 text-gray-800 dark:text-gray-200`
    }
  }

  const getNotificationIcon = (type: NotificationType) => {
    const iconClasses = "w-5 h-5 flex-shrink-0"
    
    switch (type) {
      case 'success':
        return <CheckCircle className={`${iconClasses} text-green-600 dark:text-green-400`} />
      case 'error':
        return <XCircle className={`${iconClasses} text-red-600 dark:text-red-400`} />
      case 'warning':
        return <AlertTriangle className={`${iconClasses} text-yellow-600 dark:text-yellow-400`} />
      case 'info':
        return <Info className={`${iconClasses} text-blue-600 dark:text-blue-400`} />
      default:
        return <Info className={`${iconClasses} text-gray-600 dark:text-gray-400`} />
    }
  }

  if (notifications.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm w-full">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`${getNotificationStyles(notification.type)} animate-slide-in`}
        >
          <div className="flex-shrink-0 mt-0.5">
            {getNotificationIcon(notification.type)}
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold mb-1">
              {notification.title}
            </h4>
            {notification.message && (
              <p className="text-sm opacity-90">
                {notification.message}
              </p>
            )}
          </div>
          
          <button
            onClick={() => removeNotification(notification.id)}
            className="flex-shrink-0 ml-2 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
} 