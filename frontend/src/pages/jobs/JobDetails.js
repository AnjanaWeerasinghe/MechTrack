import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent
} from '@mui/material';

const JobDetails = () => {
  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Job Details
      </Typography>
      
      <Card>
        <CardContent>
          <Typography>Job details will be implemented here</Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default JobDetails;