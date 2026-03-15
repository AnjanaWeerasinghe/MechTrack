import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { QueryClient, QueryClientProvider } from 'react-query';
import { ReactQueryDevtools } from 'react-query/devtools';
import { Toaster } from 'react-hot-toast';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/common/Layout';

// Pages
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/Dashboard';
import MechanicDashboard from './pages/mechanic/Dashboard';
import MechanicList from './pages/admin/MechanicList';
import MechanicForm from './pages/admin/MechanicForm';
import JobList from './pages/jobs/JobList';
import JobForm from './pages/jobs/JobForm';
import JobDetails from './pages/jobs/JobDetails';
import AttendanceList from './pages/attendance/AttendanceList';
import PayrollList from './pages/payroll/PayrollList';
import Reports from './pages/reports/Reports';
import Profile from './pages/profile/Profile';

// Create theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
      light: '#ff5983',
      dark: '#9a0036',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: 'Roboto, Arial, sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 300,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 400,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 400,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 500,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 500,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 500,
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
  },
});

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      cacheTime: 300000, // 5 minutes
      staleTime: 60000,   // 1 minute
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <Router>
            <div className="App">
              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                
                {/* Protected Routes */}
                <Route 
                  path="/" 
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  {/* Admin Routes */}
                  <Route 
                    path="admin/dashboard" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <AdminDashboard />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="admin/mechanics" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <MechanicList />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="admin/mechanics/new" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <MechanicForm />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="admin/mechanics/:id/edit" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <MechanicForm />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="admin/reports" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <Reports />
                      </ProtectedRoute>
                    } 
                  />

                  {/* Mechanic Routes */}
                  <Route 
                    path="mechanic/dashboard" 
                    element={
                      <ProtectedRoute requiredRole="mechanic">
                        <MechanicDashboard />
                      </ProtectedRoute>
                    } 
                  />

                  {/* Shared Routes */}
                  <Route path="jobs" element={<JobList />} />
                  <Route 
                    path="jobs/new" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <JobForm />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="jobs/:id/edit" 
                    element={
                      <ProtectedRoute requiredRole="admin">
                        <JobForm />
                      </ProtectedRoute>
                    } 
                  />
                  <Route 
                    path="jobs/:id" 
                    element={<JobDetails />} 
                  />
                  <Route path="attendance" element={<AttendanceList />} />
                  <Route 
                    path="payroll" 
                    element={
                      <PayrollList />
                    } 
                  />
                  <Route path="profile" element={<Profile />} />

                  {/* Default redirect based on role */}
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<DashboardRedirect />} />
                </Route>

                {/* Catch all route */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </div>
          </Router>

          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                theme: {
                  primary: 'green',
                  secondary: 'black',
                },
              },
            }}
          />
        </AuthProvider>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

// Component to redirect to appropriate dashboard based on user role
const DashboardRedirect = () => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate 
      to={user.role === 'admin' ? '/admin/dashboard' : '/mechanic/dashboard'} 
      replace 
    />
  );
};

export default App;