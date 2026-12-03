import { useEffect, useMemo, useState } from 'react'
import { listExercises, type Exercise, type ExerciseFilters } from '../../lib/exercisesApi'

const NO_FILTERS: ExerciseFilters = { body_parts: [], sub_parts: {}, equipment: [] }

/** Debounced exercise search with body part, muscle group and equipment filters. */
export function useExerciseSearch() {
  const [query, setQuery] = useState('')
  const [bodyPart, setBodyPartState] = useState('')
  const [subPart, setSubPart] = useState('')
  const [equipment, setEquipment] = useState('')
  const [items, setItems] = useState<Exercise[] | null>(null)
  const [filters, setFilters] = useState<ExerciseFilters>(NO_FILTERS)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      listExercises({ q: query.trim(), body_part: bodyPart, sub_part: subPart, equipment })
        .then((r) => {
          if (cancelled) return
          setItems(r.exercises)
          setFilters(r.filters)
          setError('')
        })
        .catch(() => !cancelled && setError('Could not load the exercise library'))
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, bodyPart, subPart, equipment])

  const subOptions = useMemo(
    () => (bodyPart ? filters.sub_parts[bodyPart] ?? [] : Array.from(new Set(Object.values(filters.sub_parts).flat())).sort()),
    [bodyPart, filters],
  )

  return {
    query, setQuery, bodyPart, subPart, setSubPart, equipment, setEquipment, items, filters, error, subOptions,
    setBodyPart: (v: string) => { setBodyPartState(v); setSubPart('') },
    filtered: Boolean(query.trim() || bodyPart || subPart || equipment),
    reset: () => { setQuery(''); setBodyPartState(''); setSubPart(''); setEquipment('') },
  }
}

export type ExerciseSearch = ReturnType<typeof useExerciseSearch>
