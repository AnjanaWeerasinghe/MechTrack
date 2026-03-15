import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent
} from '@mui/material';

const Reports = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Reports & Analytics
      </Typography>
      
      <Card>
        <CardContent>
          <Typography>Reports will be implemented here</Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default Reports;