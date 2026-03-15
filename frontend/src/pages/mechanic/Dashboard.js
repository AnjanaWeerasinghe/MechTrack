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
import ClockInOut from '../../components/attendance/ClockInOut';

const MechanicDashboard = () => {
  const { data: dashboardData, isLoading, error } = useQuery(
    ['mechanic-dashboard'],
    reportService.getMechanicDashboard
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

  const profile = dashboardData?.data?.profile || {};
  const jobs = dashboardData?.data?.jobs || {};
  const attendance = dashboardData?.data?.attendance || {};

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome, {profile.name || 'Mechanic'}!
      </Typography>
      
      <Grid container spacing={3}>
        {/* Clock In/Out */}
        <Grid item xs={12} md={6}>
          <ClockInOut />
        </Grid>
        
        {/* Quick Stats */}
        <Grid item xs={12} md={6}>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">Assigned Jobs</Typography>
                  <Typography variant="h4">{jobs.totalAssigned || 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">In Progress</Typography>
                  <Typography variant="h4">{jobs.inProgress || 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">Completed</Typography>
                  <Typography variant="h4">{jobs.completed || 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6">Monthly Hours</Typography>
                  <Typography variant="h4">{attendance.monthlyHours || 0}</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Container>
  );
};

export default MechanicDashboard;