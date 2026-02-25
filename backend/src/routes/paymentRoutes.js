const express = require('express');
const router = express.Router();
const { authenticateMerchant } = require('../middleware/authMiddleware');
const paymentService = require('../services/paymentService');
const pool = require('../config/database');

// Get dashboard stats (authenticated)
router.get('/api/v1/dashboard/stats', authenticateMerchant, async (req, res) => {
  try {
    const stats = await paymentService.getPaymentStats(req.merchantId);
    
    const successRate = stats.total_transactions === 0 
      ? 0 
      : Math.round((stats.successful_transactions / stats.total_transactions) * 100);
    
    res.status(200).json({
      total_transactions: stats.total_transactions,
      total_amount: stats.total_amount,
      successful_transactions: stats.successful_transactions,
      successful_amount: stats.successful_amount,
      success_rate: successRate
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Get all payments for dashboard (authenticated)
router.get('/api/v1/dashboard/payments', authenticateMerchant, async (req, res) => {
  try {
    const payments = await paymentService.getAllPaymentsByMerchant(req.merchantId);
    res.status(200).json(payments);
  } catch (error) {
    console.error('Error getting payments:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Create payment (authenticated)
router.post('/api/v1/payments', authenticateMerchant, async (req, res) => {
  try {
    const payment = await paymentService.createPayment(req.merchantId, req.body);
    res.status(201).json(payment);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: {
          code: error.code,
          description: error.description
        }
      });
    }
    console.error('Error creating payment:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Get payment (authenticated)
router.get('/api/v1/payments/:payment_id', authenticateMerchant, async (req, res) => {
  try {
    const payment = await paymentService.getPayment(req.params.payment_id, req.merchantId);
    res.status(200).json(payment);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: {
          code: error.code,
          description: error.description
        }
      });
    }
    console.error('Error getting payment:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Public endpoint for checkout: Create payment without auth
router.post('/api/v1/payments/public', async (req, res) => {
  try {
    const { order_id, method, vpa, card } = req.body;

    // Verify order exists and get merchant info
    const orderResult = await pool.query(
      'SELECT merchant_id FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND_ERROR',
          description: 'Order not found'
        }
      });
    }

    const merchantId = orderResult.rows[0].merchant_id;

    // Use paymentService with merchant ID
    const payment = await paymentService.createPayment(merchantId, req.body);
    res.status(201).json(payment);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        error: {
          code: error.code,
          description: error.description
        }
      });
    }
    console.error('Error creating payment:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

// Public endpoint for checkout: Get payment details without auth
router.get('/api/v1/payments/:payment_id/public', async (req, res) => {
  try {
    const payment = await paymentService.getPaymentById(req.params.payment_id);

    if (!payment) {
      return res.status(404).json({
        error: {
          code: 'NOT_FOUND_ERROR',
          description: 'Payment not found'
        }
      });
    }

    const response = {
      id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      status: payment.status,
      created_at: payment.created_at,
      updated_at: payment.updated_at
    };

    if (payment.vpa) {
      response.vpa = payment.vpa;
    }

    if (payment.card_network) {
      response.card_network = payment.card_network;
      response.card_last4 = payment.card_last4;
    }

    res.status(200).json(response);
  } catch (error) {
    console.error('Error getting payment:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Internal server error'
      }
    });
  }
});

module.exports = router;
