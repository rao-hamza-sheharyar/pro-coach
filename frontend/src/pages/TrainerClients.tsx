import AppFrame from '../components/AppFrame'
import ClientsSection from '../components/ClientsSection'

export default function TrainerClients() {
  return (
    <AppFrame active="clients" requireRole="trainer">
      <ClientsSection />
    </AppFrame>
  )
}
