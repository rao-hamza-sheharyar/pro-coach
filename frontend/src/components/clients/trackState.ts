import type { ClientTrack, PrepCategory, TrackInput } from '../../lib/api'

export interface TrackState {
  client_track: ClientTrack
  prep_category: PrepCategory
  contest_name: string
  show_date: string
}

export const emptyTrack: TrackState = { client_track: 'general_fitness', prep_category: 'natural', contest_name: '', show_date: '' }

export const toTrackInput = (t: TrackState): TrackInput =>
  t.client_track === 'contest_prep'
    ? { client_track: t.client_track, prep_category: t.prep_category, contest_name: t.contest_name, show_date: t.show_date }
    : { client_track: t.client_track }
