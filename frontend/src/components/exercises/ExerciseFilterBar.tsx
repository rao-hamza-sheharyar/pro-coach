import { humanize } from '../../lib/exercisesApi'
import { Field, SearchInput, Select, cx } from '../ui'
import type { ExerciseSearch } from './useExerciseSearch'

export default function ExerciseFilterBar({ search, className }: { search: ExerciseSearch; className?: string }) {
  return (
    <div className={cx('grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4', className)}>
      <Field label="Search" className="sm:col-span-2 lg:col-span-1" hideLabel>
        <SearchInput label="Search exercises" placeholder="Search exercises" value={search.query} onChange={search.setQuery} />
      </Field>
      <Field label="Body part" hideLabel>
        <Select aria-label="Body part" value={search.bodyPart} onChange={(e) => search.setBodyPart(e.target.value)}>
          <option value="">All body parts</option>
          {search.filters.body_parts.map((b) => <option key={b} value={b}>{humanize(b)}</option>)}
        </Select>
      </Field>
      <Field label="Muscle group" hideLabel>
        <Select aria-label="Muscle group" value={search.subPart} onChange={(e) => search.setSubPart(e.target.value)}>
          <option value="">All muscle groups</option>
          {search.subOptions.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </Select>
      </Field>
      <Field label="Equipment" hideLabel>
        <Select aria-label="Equipment" value={search.equipment} onChange={(e) => search.setEquipment(e.target.value)}>
          <option value="">All equipment</option>
          {search.filters.equipment.map((q) => <option key={q} value={q}>{humanize(q)}</option>)}
        </Select>
      </Field>
    </div>
  )
}
