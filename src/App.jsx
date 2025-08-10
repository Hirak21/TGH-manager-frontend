import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/ui/toast';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import NewBooking from './pages/NewBooking';
import Bookings from './pages/Bookings';
import Services from './pages/Services';
import Reports from './pages/Reports';
import CheckIn from './pages/CheckIn';
import ChatWidget from './components/ChatWidget';
import { isAuthenticated } from './lib/auth';
import './App.css';

function App() {
  return (
    <ToastProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route 
            path="/login" 
            element={
              isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Login />
            } 
          />
          
          {/* Public check-in route */}
          <Route path="/checkin/:bookingId" element={<CheckIn />} />
          
          {/* Protected routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="bookings/new" element={<NewBooking />} />
            <Route path="services" element={<Services />} />
            <Route path="reports" element={<Reports />} />
          </Route>
          
          {/* Default redirect */}
          <Route 
            path="/" 
            element={
              <Navigate to={isAuthenticated() ? "/dashboard" : "/login"} replace />
            } 
          />
          
          {/* Catch all route */}
          <Route 
            path="*" 
            element={
              <Navigate to={isAuthenticated() ? "/dashboard" : "/login"} replace />
            } 
          />
        </Routes>
        
        {/* Chat Widget - Available on all pages */}
        <ChatWidget />
      </Router>
    </ToastProvider>
  );
}

export default App;
