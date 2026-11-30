import { useCallback, useEffect, useState } from 'react'

export interface LoadState<T> {
  data: T | null
  loading: boolean
  error: string
  setData: (updater: (prev: T | null) => T | null) => void
  reload: () => void
}

/** Runs +loader+ whenever +deps+ change; keeps previous data while reloading. */
export function useLoad<T>(loader: () => Promise<T>, deps: readonly unknown[], errorMessage = 'Something went wrong'): LoadState<T> {
  const [data, setDataState] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    loader()
      .then((result) => {
        if (cancelled) return
        setDataState(result)
        setError('')
      })
      .catch(() => {
        if (!cancelled) setError(errorMessage)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => {
    setLoading(true)
    setTick((t) => t + 1)
  }, [])

  return { data, loading, error, setData: setDataState, reload }
}
