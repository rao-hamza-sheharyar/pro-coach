import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import ClientDashboard from './pages/ClientDashboard'
import Dashboard from './pages/Dashboard'
import Fees from './pages/Fees'
import Intake from './pages/Intake'
import Invoice from './pages/Invoice'
import Login from './pages/Login'
import Signup from './pages/Signup'
import TrainerClients from './pages/TrainerClients'
import WorkoutPlanPage from './pages/WorkoutPlanPage'

export default function App() {
  return (
    <Routes>
      <Route path="/intake/:token" element={<Intake />} />
      <Route path="/invoices/:token" element={<Invoice />} />
      <Route path="/trainer/clients" element={<ProtectedRoute><TrainerClients /></ProtectedRoute>} />
      <Route path="/trainer/clients/:id" element={<ProtectedRoute><ClientDashboard /></ProtectedRoute>} />
      <Route path="/trainer/clients/:id/workout-plan" element={<ProtectedRoute><WorkoutPlanPage /></ProtectedRoute>} />
      <Route path="/trainer/fees" element={<ProtectedRoute><Fees /></ProtectedRoute>} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
