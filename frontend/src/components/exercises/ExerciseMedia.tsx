import { useState } from 'react'
import { gifSrc, humanize, type Exercise } from '../../lib/exercisesApi'
import { DumbbellIcon, cx } from '../ui'

/** Animated GIF with a muscle-group placeholder if the image is missing or fails to load. */
export default function ExerciseMedia({ exercise, className }: { exercise: Exercise; className?: string }) {
  const src = gifSrc(exercise)
  const [failed, setFailed] = useState(false)
  return (
    <div className={cx('relative aspect-square overflow-hidden rounded-lg bg-slate-100', className)}>
      {src && !failed ? (
        <img src={src} alt={`${exercise.name} demonstration`} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-contain" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-slate-500">
          <DumbbellIcon className="h-8 w-8 text-slate-400" />
          <span className="text-xs font-medium">{humanize(exercise.sub_part ?? exercise.body_part)}</span>
        </div>
      )}
    </div>
  )
}
