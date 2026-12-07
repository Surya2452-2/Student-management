import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import Students from './pages/Students.jsx'
import StudentDetails from './pages/StudentDetails.jsx'
import StudentForm from './pages/StudentForm.jsx'
import CatalogManagement from './pages/CatalogManagement.jsx'
import StudentImport from './pages/StudentImport.jsx'
import AdminSettings from './pages/AdminSettings.jsx'
import ActivityLog from './pages/ActivityLog.jsx'
import AdminProfile from './pages/AdminProfile.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login />} />
          <Route element={<RequireAuth />}>
            <Route element={<AdminLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/students" element={<Students />} />
              <Route path="/students/import" element={<StudentImport />} />
              <Route path="/courses" element={<CatalogManagement category="courses" />} />
              <Route path="/departments" element={<CatalogManagement category="departments" />} />
              <Route path="/activity" element={<ActivityLog />} />
              <Route path="/settings" element={<AdminSettings />} />
              <Route path="/profile" element={<AdminProfile />} />
              <Route path="/students/new" element={<StudentForm />} />
              <Route path="/students/:id/edit" element={<StudentForm />} />
              <Route path="/students/:id" element={<StudentDetails />} />
            </Route>
            <Route path="/dashboard/*" element={<NotFound />} />
            <Route path="/admin" element={<NotFound />} />
            <Route path="/admin/*" element={<NotFound />} />
            <Route path="/students/*" element={<NotFound />} />
            <Route path="/courses/*" element={<NotFound />} />
            <Route path="/departments/*" element={<NotFound />} />
            <Route path="/activity/*" element={<NotFound />} />
            <Route path="/settings/*" element={<NotFound />} />
            <Route path="/profile/*" element={<NotFound />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
