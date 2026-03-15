import React from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CircularProgress
} from '@mui/material';
import { useQuery } from 'react-query';
import { reportService } from '../../services/reports';

const AdminDashboard = () => {
  const { data: dashboardData, isLoading, error } = useQuery(
    ['admin-dashboard'],
    reportService.getAdminDashboard
  );

  if (isLoading) {
    return (
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Typography color="error">Error loading dashboard data</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Admin Dashboard
      </Typography>
      
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6">Total Mechanics</Typography>
              <Typography variant="h4">
                {dashboardData?.data?.summary?.totalMechanics || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6">Active Jobs</Typography>
              <Typography variant="h4">
                {dashboardData?.data?.summary?.inProgressJobs || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6">Completed Jobs</Typography>
              <Typography variant="h4">
                {dashboardData?.data?.summary?.completedJobs || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6">Today's Attendance</Typography>
              <Typography variant="h4">
                {dashboardData?.data?.summary?.todayAttendance || 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default AdminDashboard;