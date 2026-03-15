import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Chip,
  CircularProgress,
  Alert
} from '@mui/material';
import {
  AccessTime,
  Login,
  Logout,
  Schedule
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { attendanceService } from '../../services/attendance';
import { useAuth } from '../../context/AuthContext';

const ClockInOut = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Get attendance status
  const {
    data: statusData,
    isLoading: isLoadingStatus,
    error: statusError
  } = useQuery(
    ['attendance-status'],
    attendanceService.getStatus,
    {
      enabled: user?.role === 'mechanic',
      refetchInterval: 30000, // Refresh every 30 seconds
      onError: (error) => {
        console.error('Failed to fetch attendance status:', error);
      }
    }
  );

  // Clock in mutation
  const clockInMutation = useMutation(
    attendanceService.clockIn,
    {
      onSuccess: (data) => {
        toast.success('Clocked in successfully!');
        queryClient.invalidateQueries(['attendance-status']);
        queryClient.invalidateQueries(['attendance-history']);
      },
      onError: (error) => {
        const message = error.response?.data?.message || 'Failed to clock in';
        toast.error(message);
      }
    }
  );

  // Clock out mutation
  const clockOutMutation = useMutation(
    attendanceService.clockOut,
    {
      onSuccess: (data) => {
        toast.success('Clocked out successfully!');
        queryClient.invalidateQueries(['attendance-status']);
        queryClient.invalidateQueries(['attendance-history']);
      },
      onError: (error) => {
        const message = error.response?.data?.message || 'Failed to clock out';
        toast.error(message);
      }
    }
  );

  const handleClockIn = () => {
    clockInMutation.mutate();
  };

  const handleClockOut = () => {
    clockOutMutation.mutate();
  };

  if (user?.role !== 'mechanic') {
    return (
      <Alert severity="info">
        Clock in/out functionality is only available for mechanics.
      </Alert>
    );
  }

  if (isLoadingStatus) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" p={3}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (statusError) {
    return (
      <Alert severity="error">
        Failed to load attendance status. Please try again.
      </Alert>
    );
  }

  const isClocked = statusData?.data?.isClockedIn || false;
  const attendance = statusData?.data?.attendance;
  const todaysHours = statusData?.data?.todaysHours || 0;

  return (
    <Card>
      <CardContent>
        <Box display="flex" flexDirection="column" alignItems="center" gap={3}>
          {/* Current Time */}
          <Box textAlign="center">
            <Typography variant="h4" color="primary" gutterBottom>
              {format(currentTime, 'HH:mm:ss')}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {format(currentTime, 'EEEE, MMMM do, yyyy')}
            </Typography>
          </Box>

          {/* Status */}
          <Box display="flex" alignItems="center" gap={2}>
            <AccessTime color={isClocked ? 'success' : 'disabled'} />
            <Chip
              label={isClocked ? 'CLOCKED IN' : 'CLOCKED OUT'}
              color={isClocked ? 'success' : 'default'}
              variant={isClocked ? 'filled' : 'outlined'}
            />
          </Box>

          {/* Clock in time and today's hours */}
          {isClocked && attendance && (
            <Box textAlign="center">
              <Typography variant="body2" color="text.secondary">
                Clocked in at: {format(new Date(attendance.clockIn), 'HH:mm')}
              </Typography>
            </Box>
          )}

          {todaysHours > 0 && (
            <Box display="flex" alignItems="center" gap={1}>
              <Schedule color="primary" />
              <Typography variant="body1">
                Today's Hours: <strong>{todaysHours.toFixed(2)}</strong>
              </Typography>
            </Box>
          )}

          {/* Clock In/Out Buttons */}
          <Box display="flex" gap={2}>
            {!isClocked ? (
              <Button
                variant="contained"
                color="success"
                size="large"
                startIcon={<Login />}
                onClick={handleClockIn}
                disabled={clockInMutation.isLoading}
                sx={{ minWidth: 150 }}
              >
                {clockInMutation.isLoading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  'Clock In'
                )}
              </Button>
            ) : (
              <Button
                variant="contained"
                color="error"
                size="large"
                startIcon={<Logout />}
                onClick={handleClockOut}
                disabled={clockOutMutation.isLoading}
                sx={{ minWidth: 150 }}
              >
                {clockOutMutation.isLoading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  'Clock Out'
                )}
              </Button>
            )}
          </Box>

          {/* Instructions */}
          <Typography variant="caption" color="text.secondary" textAlign="center">
            {isClocked
              ? 'Click "Clock Out" when you finish your work for the day'
              : 'Click "Clock In" to start tracking your work time'
            }
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ClockInOut;