const express = require('express');
const router = express.Router();
const { authenticateMerchant } = require('../middleware/authMiddleware');
const orderService = require('../services/orderService');
const pool = require('../config/database');

// Create order
router.post('/api/v1/orders', authenticateMerchant, async (req, res) => {
  try {
    const order = await orderService.createOrder(req.merchantId, req.body);
    res.status(201).json(order);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: {
          code: error.code,
          description: error.description
        }
      });
    }
    console.error('Error creating order:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Get order
router.get('/api/v1/orders/:order_id', authenticateMerchant, async (req, res) => {
  try {
    const order = await orderService.getOrder(req.params.order_id, req.merchantId);
    res.status(200).json(order);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: {
          code: error.code,
          description: error.description
        }
      });
    }
    console.error('Error getting order:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Public endpoint for checkout: Get order details without auth
router.get('/api/v1/orders/:order_id/public', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, amount, currency, status FROM orders WHERE id = $1',
      [req.params.order_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND_ERROR',
          description: 'Order not found'
        }
      });
    }

    const order = result.rows[0];
    res.status(200).json(order);
  } catch (error) {
    console.error('Error getting order:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

module.exports = router;
