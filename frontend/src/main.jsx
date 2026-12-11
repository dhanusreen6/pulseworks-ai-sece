import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter, Route, Routes } from 'react-router'
import App from './App.jsx'
import User from './components/User.jsx'
import Tasks from './components/Tasks.jsx'
import TaskDetails from './components/TaskDetails.jsx'
import AiAssistant from './pages/AiAssistant.jsx'
import Analytics from './pages/Analytics.jsx'
import Settings from './pages/Settings.jsx'
import Admin from './pages/Admin.jsx'
import AppLayout from './layout/applayout.jsx'
import PublicLayout from './layout/publiclayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Login from './pages/login.jsx'
import Register from './pages/register.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="signup" element={<Register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<App />} />
            <Route path="user" element={<User />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/:taskId" element={<TaskDetails />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
            <Route path="admin" element={<Admin />} />
            <Route path="assistant" element={<AiAssistant />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  </BrowserRouter>
)
