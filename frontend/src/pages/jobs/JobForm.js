import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent
} from '@mui/material';

const JobForm = () => {
  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Job Form
      </Typography>
      
      <Card>
        <CardContent>
          <Typography>Job form will be implemented here</Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default JobForm;