import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Box,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Add as AddIcon,
  Visibility as ViewIcon,
  GetApp as DownloadIcon,
  Calculate as CalculateIcon
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { payrollService } from '../../services/payroll';
import { useAuth } from '../../context/AuthContext';

const PayrollList = () => {
  const { user } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const [viewDialog, setViewDialog] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Query payroll records
  const { data: payrolls, isLoading, refetch } = useQuery(
    ['payrolls', selectedPeriod],
    () => payrollService.getPayrolls({ period: selectedPeriod }),
    { enabled: true }
  );

  const handleGeneratePayroll = async () => {
    try {
      setGenerating(true);
      await payrollService.generatePayroll();
      refetch();
    } catch (error) {
      console.error('Error generating payroll:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleViewPayroll = (payroll) => {
    setSelectedPayroll(payroll);
    setViewDialog(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'success';
      case 'pending': return 'warning';
      case 'generated': return 'info';
      default: return 'default';
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Payroll Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage employee payroll and compensation
        </Typography>
      </Box>

      {/* Controls */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Pay Period</InputLabel>
                <Select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  label="Pay Period"
                >
                  <MenuItem value="current">Current Period</MenuItem>
                  <MenuItem value="previous">Previous Period</MenuItem>
                  <MenuItem value="all">All Periods</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                {user?.role === 'admin' && (
                  <Button
                    variant="contained"
                    startIcon={<CalculateIcon />}
                    onClick={handleGeneratePayroll}
                    disabled={generating}
                  >
                    {generating ? 'Generating...' : 'Generate Payroll'}
                  </Button>
                )}
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Payroll Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Payroll Records
          </Typography>

          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Period</TableCell>
                  <TableCell>Hours Worked</TableCell>
                  <TableCell>Base Pay</TableCell>
                  <TableCell>Overtime</TableCell>
                  <TableCell>Bonus</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} sx={{ textAlign: 'center', py: 4 }}>
                      Loading payroll records...
                    </TableCell>
                  </TableRow>
                ) : !payrolls?.length ? (
                  <TableRow>
                    <TableCell colSpan={9} sx={{ textAlign: 'center', py: 4 }}>
                      No payroll records found
                    </TableCell>
                  </TableRow>
                ) : (
                  payrolls.map((payroll) => (
                    <TableRow key={payroll._id}>
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          {payroll.mechanic?.name || 'Unknown'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {payroll.mechanic?.email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {new Date(payroll.periodStart).toLocaleDateString()} -
                        {new Date(payroll.periodEnd).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{payroll.hoursWorked || 0}</TableCell>
                      <TableCell>${payroll.basePay?.toFixed(2) || '0.00'}</TableCell>
                      <TableCell>${payroll.overtimePay?.toFixed(2) || '0.00'}</TableCell>
                      <TableCell>${payroll.bonus?.toFixed(2) || '0.00'}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          ${payroll.totalPay?.toFixed(2) || '0.00'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={payroll.status || 'pending'}
                          color={getStatusColor(payroll.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => handleViewPayroll(payroll)}
                        >
                          <ViewIcon />
                        </IconButton>
                        <IconButton size="small">
                          <DownloadIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* View Payroll Dialog */}
      <Dialog
        open={viewDialog}
        onClose={() => setViewDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Payroll Details - {selectedPayroll?.mechanic?.name}
        </DialogTitle>
        <DialogContent>
          {selectedPayroll && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Pay Period:</Typography>
                <Typography>
                  {new Date(selectedPayroll.periodStart).toLocaleDateString()} -
                  {new Date(selectedPayroll.periodEnd).toLocaleDateString()}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Total Hours:</Typography>
                <Typography>{selectedPayroll.hoursWorked}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Hourly Rate:</Typography>
                <Typography>${selectedPayroll.hourlyRate?.toFixed(2)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Overtime Hours:</Typography>
                <Typography>{selectedPayroll.overtimeHours || 0}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Base Pay:</Typography>
                <Typography>${selectedPayroll.basePay?.toFixed(2)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Overtime Pay:</Typography>
                <Typography>${selectedPayroll.overtimePay?.toFixed(2)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2">Performance Bonus:</Typography>
                <Typography>${selectedPayroll.bonus?.toFixed(2)}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="primary">Total Pay:</Typography>
                <Typography variant="h6" color="primary">
                  ${selectedPayroll.totalPay?.toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default PayrollList;