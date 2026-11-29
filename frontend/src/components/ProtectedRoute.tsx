import { Navigate } from 'react-router-dom'
import { getToken } from '../lib/api'

export default function ProtectedRoute({ children }: { children: React.ReactElement }) {
  return getToken() ? children : <Navigate to="/login" replace />
}
