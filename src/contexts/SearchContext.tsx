import React, { createContext, useContext, useState, ReactNode } from 'react'

export interface SearchContextType {
  searchQuery: string
  selectedEmotions: string[]
  setSearchQuery: (query: string) => void
  setSelectedEmotions: (emotions: string[]) => void
  isSearchActive: boolean
  isSearchOpen: boolean
  toggleSearch: () => void
}

const SearchContext = createContext<SearchContextType | undefined>(undefined)

export const SearchProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([])
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  const isSearchActive = searchQuery.trim() !== '' || selectedEmotions.length > 0

  const toggleSearch = () => {
    setIsSearchOpen(prev => !prev)
  }

  return (
    <SearchContext.Provider
      value={{
        searchQuery,
        selectedEmotions,
        setSearchQuery,
        setSelectedEmotions,
        isSearchActive,
        isSearchOpen,
        toggleSearch,
      }}
    >
      {children}
    </SearchContext.Provider>
  )
}

export const useSearch = () => {
  const context = useContext(SearchContext)
  if (!context) {
    throw new Error('useSearch must be used within a SearchProvider')
  }
  return context
} 