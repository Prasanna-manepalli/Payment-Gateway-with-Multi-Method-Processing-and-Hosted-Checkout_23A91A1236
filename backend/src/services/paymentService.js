const pool = require('../config/database');
const { generatePaymentId } = require('./idGeneratorService');
const { validateVPA, validateCardNumber, detectCardNetwork, validateExpiry } = require('./validationService');

class PaymentService {
  async createPayment(merchantId, paymentData) {
    const { order_id, method, vpa, card } = paymentData;

    // Get order to verify it exists and belongs to merchant
    const orderResult = await pool.query(
      'SELECT id, merchant_id, amount, currency FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      throw {
        statusCode: 404,
        code: 'NOT_FOUND_ERROR',
        description: 'Order not found'
      };
    }

    const order = orderResult.rows[0];

    // Verify order belongs to authenticated merchant
    if (order.merchant_id.toString() !== merchantId.toString()) {
      throw {
        statusCode: 400,
        code: 'BAD_REQUEST_ERROR',
        description: 'Order does not belong to this merchant'
      };
    }

    // Validate payment method
    if (!method || (method !== 'upi' && method !== 'card')) {
      throw {
        statusCode: 400,
        code: 'BAD_REQUEST_ERROR',
        description: 'Invalid payment method'
      };
    }

    let cardNetwork = null;
    let cardLast4 = null;

    // Validate based on method
    if (method === 'upi') {
      if (!vpa) {
        throw {
          statusCode: 400,
          code: 'BAD_REQUEST_ERROR',
          description: 'VPA is required for UPI payments'
        };
      }

      if (!validateVPA(vpa)) {
        throw {
          statusCode: 400,
          code: 'INVALID_VPA',
          description: 'Invalid VPA format'
        };
      }
    } else if (method === 'card') {
      if (!card || !card.number || !card.expiry_month || !card.expiry_year || !card.cvv || !card.holder_name) {
        throw {
          statusCode: 400,
          code: 'BAD_REQUEST_ERROR',
          description: 'Card details are incomplete'
        };
      }

      if (!validateCardNumber(card.number)) {
        throw {
          statusCode: 400,
          code: 'INVALID_CARD',
          description: 'Invalid card number'
        };
      }

      if (!validateExpiry(card.expiry_month, card.expiry_year)) {
        throw {
          statusCode: 400,
          code: 'EXPIRED_CARD',
          description: 'Card has expired'
        };
      }

      cardNetwork = detectCardNetwork(card.number);
      cardLast4 = card.number.replace(/\s|-/g, '').slice(-4);
    }

    // Generate payment ID
    const paymentId = generatePaymentId();
    const now = new Date().toISOString();

    // Create payment with processing status
    const insertResult = await pool.query(
      `INSERT INTO payments (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, order_id, amount, currency, method, status, vpa, card_network, card_last4, created_at`,
      [
        paymentId,
        order_id,
        merchantId,
        order.amount,
        order.currency,
        method,
        'processing',
        method === 'upi' ? vpa : null,
        cardNetwork,
        cardLast4,
        now,
        now
      ]
    );

    const payment = insertResult.rows[0];

    // Process payment asynchronously
    this.processPaymentAsync(paymentId, method, merchantId);

    return {
      id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      status: payment.status,
      vpa: payment.vpa,
      card_network: payment.card_network,
      card_last4: payment.card_last4,
      created_at: payment.created_at
    };
  }

  async processPaymentAsync(paymentId, method, merchantId) {
    try {
      // Get processing delay
      let processingDelay = 5000; // Default 5 seconds
      
      if (process.env.TEST_MODE === 'true') {
        processingDelay = parseInt(process.env.TEST_PROCESSING_DELAY) || 1000;
      } else {
        const minDelay = parseInt(process.env.PROCESSING_DELAY_MIN) || 5000;
        const maxDelay = parseInt(process.env.PROCESSING_DELAY_MAX) || 10000;
        processingDelay = Math.random() * (maxDelay - minDelay) + minDelay;
      }

      // Wait for processing delay
      await new Promise(resolve => setTimeout(resolve, processingDelay));

      // Determine success/failure
      let isSuccess = false;
      
      if (process.env.TEST_MODE === 'true') {
        isSuccess = process.env.TEST_PAYMENT_SUCCESS !== 'false';
      } else {
        const successRate = method === 'upi'
          ? (parseFloat(process.env.UPI_SUCCESS_RATE) || 0.90)
          : (parseFloat(process.env.CARD_SUCCESS_RATE) || 0.95);
        isSuccess = Math.random() < successRate;
      }

      const now = new Date().toISOString();

      if (isSuccess) {
        // Update payment to success
        await pool.query(
          `UPDATE payments SET status = $1, updated_at = $2 WHERE id = $3`,
          ['success', now, paymentId]
        );
      } else {
        // Update payment to failed with error details
        const errorCode = method === 'upi' ? 'UPI_PROCESSING_ERROR' : 'CARD_PROCESSING_ERROR';
        const errorDescription = method === 'upi'
          ? 'UPI service temporarily unavailable'
          : 'Card transaction declined';

        await pool.query(
          `UPDATE payments SET status = $1, error_code = $2, error_description = $3, updated_at = $4 WHERE id = $5`,
          ['failed', errorCode, errorDescription, now, paymentId]
        );
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      const now = new Date().toISOString();
      await pool.query(
        `UPDATE payments SET status = $1, error_code = $2, error_description = $3, updated_at = $4 WHERE id = $5`,
        ['failed', 'SYSTEM_ERROR', 'Payment processing failed', now, paymentId]
      );
    }
  }

  async getPayment(paymentId, merchantId) {
    const result = await pool.query(
      `SELECT id, order_id, amount, currency, method, status, vpa, card_network, card_last4, error_code, error_description, created_at, updated_at
       FROM payments
       WHERE id = $1 AND merchant_id = $2`,
      [paymentId, merchantId]
    );

    if (result.rows.length === 0) {
      throw {
        statusCode: 404,
        code: 'NOT_FOUND_ERROR',
        description: 'Payment not found'
      };
    }

    const payment = result.rows[0];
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

    if (payment.error_code) {
      response.error_code = payment.error_code;
      response.error_description = payment.error_description;
    }

    return response;
  }

  async getPaymentById(paymentId) {
    const result = await pool.query(
      `SELECT id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4, error_code, error_description, created_at, updated_at
       FROM payments
       WHERE id = $1`,
      [paymentId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const payment = result.rows[0];
    return payment;
  }

  async getAllPaymentsByMerchant(merchantId) {
    const result = await pool.query(
      `SELECT id, order_id, amount, currency, method, status, vpa, card_network, card_last4, created_at, updated_at
       FROM payments
       WHERE merchant_id = $1
       ORDER BY created_at DESC`,
      [merchantId]
    );

    return result.rows.map(payment => {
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

      return response;
    });
  }

  async getPaymentStats(merchantId) {
    const totalResult = await pool.query(
      'SELECT COUNT(*) as count, SUM(amount) as total_amount FROM payments WHERE merchant_id = $1',
      [merchantId]
    );

    const successResult = await pool.query(
      'SELECT COUNT(*) as count, SUM(amount) as total_amount FROM payments WHERE merchant_id = $1 AND status = $2',
      [merchantId, 'success']
    );

    const total = totalResult.rows[0];
    const success = successResult.rows[0];

    return {
      total_transactions: parseInt(total.count) || 0,
      total_amount: parseInt(total.total_amount) || 0,
      successful_transactions: parseInt(success.count) || 0,
      successful_amount: parseInt(success.total_amount) || 0
    };
  }
}

module.exports = new PaymentService();
