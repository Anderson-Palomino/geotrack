import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/auth/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import TimesheetPage from './pages/TimesheetPage'
import ProyectosPage from './pages/ProyectosPage'
import EstadisticasPage from './pages/EstadisticasPage'
import CargaPage from './pages/CargaPage'
import ChatPage from './pages/ChatPage'
import NoticiasPage from './pages/NoticiasPage'
import GeoBreakPage from './pages/GeoBreakPage'

const Placeholder = ({ name }) => (
  <div className="flex flex-col items-center justify-center h-64 gap-3">
    <div className="text-5xl opacity-30">🚧</div>
    <div className="text-tx3 text-sm">{name} — próximamente</div>
  </div>
)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index                  element={<DashboardPage />} />
          <Route path="timesheet"       element={<TimesheetPage />} />
          <Route path="proyectos"       element={<ProyectosPage />} />
          <Route path="estadisticas"    element={<EstadisticasPage />} />
          <Route path="carga"           element={<CargaPage />} />
          <Route path="chat"            element={<ChatPage />} />
          <Route path="noticias"        element={<NoticiasPage />} />
          <Route path="geobreak"        element={<GeoBreakPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
