import React from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent
} from '@mui/material';

const MechanicForm = () => {
  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Add Mechanic
      </Typography>
      
      <Card>
        <CardContent>
          <Typography>Mechanic form will be implemented here</Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default MechanicForm;