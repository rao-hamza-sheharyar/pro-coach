import type { Status } from '../lib/api'
import { Badge, type BadgeTone } from './ui'

const tones: Record<Status, BadgeTone> = { active: 'success', paused: 'warning', archived: 'neutral' }

export default function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={tones[status]} dot><span className="capitalize">{status}</span></Badge>
}
