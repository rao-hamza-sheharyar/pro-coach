import { GIF_ATTRIBUTION, humanize, type Exercise } from '../../lib/exercisesApi'
import { Badge, Button, Modal, ModalFooter } from '../ui'
import ExerciseMedia from './ExerciseMedia'

export default function ExerciseModal({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  return (
    <Modal title={exercise.name} description={`${humanize(exercise.body_part)}${exercise.equipment ? ` · ${humanize(exercise.equipment)}` : ''}`} size="lg" onClose={onClose}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="space-y-1.5">
          <ExerciseMedia exercise={exercise} />
          {exercise.gif_url && <p className="text-[11px] leading-4 text-slate-500">{GIF_ATTRIBUTION}</p>}
        </div>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {exercise.sub_part && <Badge tone="accent">{humanize(exercise.sub_part)}</Badge>}
            {exercise.target_muscle && <Badge tone="info">Target: {humanize(exercise.target_muscle)}</Badge>}
            {exercise.equipment && <Badge>{humanize(exercise.equipment)}</Badge>}
          </div>
          {exercise.secondary_muscles.length > 0 && (
            <div>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Secondary muscles</h3>
              <p className="text-sm text-slate-800">{exercise.secondary_muscles.map(humanize).join(', ')}</p>
            </div>
          )}
          <div>
            <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">How to perform</h3>
            {exercise.instructions.length > 0 ? (
              <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-800 marker:text-slate-400">
                {exercise.instructions.map((s, i) => <li key={i} className="break-words pl-1">{s}</li>)}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">No instructions available for this exercise.</p>
            )}
          </div>
        </div>
      </div>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>Close</Button>
      </ModalFooter>
    </Modal>
  )
}
