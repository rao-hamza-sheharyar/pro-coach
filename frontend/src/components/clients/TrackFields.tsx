import type { ClientTrack, PrepCategory } from '../../lib/api'
import { Field, Input, SegmentedControl } from '../ui'
import type { TrackState } from './trackState'

interface Props {
  value: TrackState
  onChange: (next: TrackState) => void
}

export default function TrackFields({ value, onChange }: Props) {
  const set = <K extends keyof TrackState>(key: K, v: TrackState[K]) => onChange({ ...value, [key]: v })
  return (
    <div className="space-y-4">
      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-700">Client track</span>
        <SegmentedControl<ClientTrack>
          label="Client track"
          value={value.client_track}
          onChange={(v) => set('client_track', v)}
          options={[{ value: 'general_fitness', label: 'General Fitness' }, { value: 'contest_prep', label: 'Contest Prep' }]}
        />
      </div>
      {value.client_track === 'contest_prep' && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Prep category</span>
            <SegmentedControl<PrepCategory>
              label="Prep category"
              value={value.prep_category}
              onChange={(v) => set('prep_category', v)}
              options={[{ value: 'natural', label: 'Natural' }, { value: 'enhanced', label: 'Enhanced' }]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contest name" hint="Optional">
              <Input value={value.contest_name} maxLength={120} onChange={(e) => set('contest_name', e.target.value)} />
            </Field>
            <Field label="Show date" hint="Optional — leave blank if not decided">
              <Input type="date" value={value.show_date} onChange={(e) => set('show_date', e.target.value)} />
            </Field>
          </div>
        </div>
      )}
    </div>
  )
}
