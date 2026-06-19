import { useState, useEffect } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  // Initialize query state from URL if present
  const [query, setQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      return params.get('q') || ''
    }
    return ''
  })
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Sync query state to URL
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const currentQ = params.get('q') || ''
    if (currentQ !== query) {
      if (query.trim()) {
        params.set('q', query)
      } else {
        params.delete('q')
      }
      const newUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '')
      window.history.replaceState(null, '', newUrl)
    }
  }, [query])

  useEffect(() => {
    let isCancelled = false

    const performSearch = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await searchItems(query)
        if (!isCancelled) {
          setResults(res)
          setIsLoading(false)
        }
      } catch (err: any) {
        if (!isCancelled) {
          setError(err?.message || 'Something went wrong while searching.')
          setIsLoading(false)
        }
      }
    }

    // If query is empty, perform search immediately to clear or show all items
    if (query.trim() === '') {
      performSearch()
      return () => {
        isCancelled = true
      }
    }

    // Debounce the search request by 300ms for active typing
    const timer = setTimeout(performSearch, 300)

    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [query])

  return { query, setQuery, results, isLoading, error }
}

