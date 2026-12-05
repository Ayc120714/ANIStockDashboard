import React from 'react';
import { Box } from '@mui/material';
import AlgoDailyReviewPanel from './AlgoDailyReviewPanel';

/** Algo performance shows only the live ₹50K paper book (backend b78d192). */
export default function AlgoPerformancePage() {
  return (
    <Box sx={{ maxWidth: 1320, mx: 'auto' }}>
      <AlgoDailyReviewPanel />
    </Box>
  );
}
