const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get test merchant
router.get('/api/v1/test/merchant', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, api_key FROM merchants WHERE email = $1`,
      ['test@example.com']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND_ERROR',
          description: 'Test merchant not found'
        }
      });
    }

    const merchant = result.rows[0];
    res.status(200).json({
      id: merchant.id,
      email: merchant.email,
      api_key: merchant.api_key,
      seeded: true
    });
  } catch (error) {
    console.error('Error getting test merchant:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

module.exports = router;
