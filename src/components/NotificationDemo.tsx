import React from 'react'
import { useNotifications } from '../contexts/NotificationContext'

export default function NotificationDemo() {
  const { showSuccess, showError, showWarning, showInfo } = useNotifications()

  return (
    <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
        Notification System Demo
      </h3>
      
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => showSuccess('Success!', 'Your action was completed successfully.')}
          className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors duration-200"
        >
          Show Success
        </button>
        
        <button
          onClick={() => showError('Error!', 'Something went wrong. Please try again.')}
          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200"
        >
          Show Error
        </button>
        
        <button
          onClick={() => showWarning('Warning!', 'Please be careful with this action.')}
          className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors duration-200"
        >
          Show Warning
        </button>
        
        <button
          onClick={() => showInfo('Info!', 'Here is some helpful information.')}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-200"
        >
          Show Info
        </button>
      </div>
      
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
        Click the buttons above to test different types of notifications. They will appear in the top-right corner.
      </p>
    </div>
  )
} 