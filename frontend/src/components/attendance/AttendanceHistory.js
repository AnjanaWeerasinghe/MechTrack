import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
  Box,
  Chip,
  IconButton,
  TextField,
  Button,
  Grid,
  Paper,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  FilterList,
  Download,
  Refresh
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useQuery } from 'react-query';
import { format, parseISO } from 'date-fns';
import { attendanceService } from '../../services/attendance';
import { useAuth } from '../../context/AuthContext';

const AttendanceHistory = () => {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filters, setFilters] = useState({
    startDate: null,
    endDate: null,
    mechanicId: user?.role === 'mechanic' ? 'current' : ''
  });
  const [showFilters, setShowFilters] = useState(false);

  // Get attendance history
  const {
    data: historyData,
    isLoading,
    error,
    refetch,
    isFetching
  } = useQuery(
    ['attendance-history', { page: page + 1, limit: rowsPerPage, ...filters }],
    () => attendanceService.getHistory({
      page: page + 1,
      limit: rowsPerPage,
      startDate: filters.startDate ? format(filters.startDate, 'yyyy-MM-dd') : null,
      endDate: filters.endDate ? format(filters.endDate, 'yyyy-MM-dd') : null,
      mechanicId: filters.mechanicId === 'current' ? undefined : filters.mechanicId
    }),
    {
      keepPreviousData: true,
      onError: (error) => {
        console.error('Failed to fetch attendance history:', error);
      }
    }
  );

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
    setPage(0); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      startDate: null,
      endDate: null,
      mechanicId: user?.role === 'mechanic' ? 'current' : ''
    });
    setPage(0);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present':
        return 'success';
      case 'absent':
        return 'error';
      case 'late':
        return 'warning';
      case 'half-day':
        return 'info';
      default:
        return 'default';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    try {
      return format(parseISO(timeString), 'HH:mm');
    } catch (error) {
      return '-';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      return format(parseISO(dateString), 'MMM dd, yyyy');
    } catch (error) {
      return '-';
    }
  };

  if (error) {
    return (
      <Alert severity="error">
        Failed to load attendance history. Please try again.
        <Button onClick={() => refetch()} sx={{ ml: 2 }}>
          Retry
        </Button>
      </Alert>
    );
  }

  const attendanceRecords = historyData?.data?.attendanceRecords || [];
  const summary = historyData?.data?.summary || {};
  const pagination = historyData?.data?.pagination || {};

  return (
    <Card>
      <CardHeader
        title="Attendance History"
        action={
          <Box display="flex" gap={1}>
            <IconButton
              onClick={() => setShowFilters(!showFilters)}
              color={showFilters ? 'primary' : 'default'}
            >
              <FilterList />
            </IconButton>
            <IconButton 
              onClick={() => refetch()}
              disabled={isFetching}
            >
              {isFetching ? <CircularProgress size={20} /> : <Refresh />}
            </IconButton>
          </Box>
        }
      />

      <CardContent>
        {/* Summary */}
        {Object.keys(summary).length > 0 && (
          <Paper sx={{ p: 2, mb: 2, bgcolor: 'primary.50' }}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={4}>
                <Typography variant="body2" color="text.secondary">
                  Total Hours
                </Typography>
                <Typography variant="h6">
                  {summary.totalHours || 0}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Typography variant="body2" color="text.secondary">
                  Total Days
                </Typography>
                <Typography variant="h6">
                  {summary.totalDays || 0}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Typography variant="body2" color="text.secondary">
                  Average Hours/Day
                </Typography>
                <Typography variant="h6">
                  {summary.averageHoursPerDay || 0}
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        )}

        {/* Filters */}
        {showFilters && (
          <Paper sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={3}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="Start Date"
                    value={filters.startDate}
                    onChange={(date) => handleFilterChange('startDate', date)}
                    renderInput={(params) => <TextField {...params} size="small" fullWidth />}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid item xs={12} sm={3}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="End Date"
                    value={filters.endDate}
                    onChange={(date) => handleFilterChange('endDate', date)}
                    renderInput={(params) => <TextField {...params} size="small" fullWidth />}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Button
                  variant="outlined"
                  onClick={clearFilters}
                  size="small"
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>
          </Paper>
        )}

        {/* Table */}
        {isLoading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    {user?.role === 'admin' && <TableCell>Mechanic</TableCell>}
                    <TableCell>Clock In</TableCell>
                    <TableCell>Clock Out</TableCell>
                    <TableCell>Hours Worked</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {attendanceRecords.length === 0 ? (
                    <TableRow>
                      <TableCell 
                        colSpan={user?.role === 'admin' ? 6 : 5} 
                        align="center"
                      >
                        <Typography variant="body2" color="text.secondary">
                          No attendance records found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendanceRecords.map((record) => (
                      <TableRow key={record._id}>
                        <TableCell>
                          {formatDate(record.date)}
                        </TableCell>
                        {user?.role === 'admin' && (
                          <TableCell>
                            {record.mechanicId?.name || 'Unknown'}
                          </TableCell>
                        )}
                        <TableCell>
                          {formatTime(record.clockIn)}
                        </TableCell>
                        <TableCell>
                          {formatTime(record.clockOut)}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {record.hoursWorked ? `${record.hoursWorked.toFixed(2)}h` : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={record.status}
                            color={getStatusColor(record.status)}
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Pagination */}
            <TablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={pagination.total || 0}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default AttendanceHistory;