import React from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  Card,
  CardContent
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const MechanicList = () => {
  const navigate = useNavigate();

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Mechanics</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/admin/mechanics/new')}
        >
          Add Mechanic
        </Button>
      </Box>
      
      <Card>
        <CardContent>
          <Typography>Mechanic list will be implemented here</Typography>
        </CardContent>
      </Card>
    </Container>
  );
};

export default MechanicList;