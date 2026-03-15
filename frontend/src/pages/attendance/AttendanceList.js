import React from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Breadcrumbs,
  Link
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Home, Schedule } from '@mui/icons-material';
import ClockInOut from '../../components/attendance/ClockInOut';
import AttendanceHistory from '../../components/attendance/AttendanceHistory';
import { useAuth } from '../../context/AuthContext';

const AttendanceList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Breadcrumbs */}
      <Breadcrumbs sx={{ mb: 3 }}>
        <Link
          component={RouterLink}
          to={user?.role === 'admin' ? '/admin/dashboard' : '/mechanic/dashboard'}
          color="inherit"
          sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}
        >
          <Home sx={{ mr: 0.5 }} fontSize="inherit" />
          Dashboard
        </Link>
        <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.primary' }}>
          <Schedule sx={{ mr: 0.5 }} fontSize="inherit" />
          Attendance
        </Box>
      </Breadcrumbs>

      {/* Page Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Attendance Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {user?.role === 'mechanic'
            ? 'Track your work hours and view your attendance history'
            : 'View attendance records and manage time tracking'
          }
        </Typography>
      </Box>

      {/* Main Content */}
      <Grid container spacing={3}>
        {/* Clock In/Out Section - Only for mechanics */}
        {user?.role === 'mechanic' && (
          <Grid item xs={12} lg={4}>
            <Box sx={{ position: 'sticky', top: 24 }}>
              <ClockInOut />
            </Box>
          </Grid>
        )}

        {/* Attendance History */}
        <Grid item xs={12} lg={user?.role === 'mechanic' ? 8 : 12}>
          <AttendanceHistory />
        </Grid>
      </Grid>
    </Container>
  );
};

export default AttendanceList;