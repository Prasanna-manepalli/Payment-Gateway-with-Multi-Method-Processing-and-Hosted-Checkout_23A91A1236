const pool = require('../config/database');
const { generateOrderId } = require('./idGeneratorService');

class OrderService {
  async createOrder(merchantId, orderData) {
    const { amount, currency = 'INR', receipt, notes } = orderData;

    // Validate amount
    if (!amount || amount < 100) {
      throw {
        statusCode: 400,
        code: 'BAD_REQUEST_ERROR',
        description: 'amount must be at least 100'
      };
    }

    const orderId = generateOrderId();
    const now = new Date().toISOString();

    const result = await pool.query(
      `INSERT INTO orders (id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at`,
      [
        orderId,
        merchantId,
        amount,
        currency,
        receipt || null,
        notes ? JSON.stringify(notes) : null,
        'created',
        now,
        now
      ]
    );

    const order = result.rows[0];
    return {
      id: order.id,
      merchant_id: order.merchant_id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      notes: order.notes ? JSON.parse(order.notes) : {},
      status: order.status,
      created_at: order.created_at,
      updated_at: order.updated_at
    };
  }

  async getOrder(orderId, merchantId) {
    const result = await pool.query(
      `SELECT id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at
       FROM orders
       WHERE id = $1 AND merchant_id = $2`,
      [orderId, merchantId]
    );

    if (result.rows.length === 0) {
      throw {
        statusCode: 404,
        code: 'NOT_FOUND_ERROR',
        description: 'Order not found'
      };
    }

    const order = result.rows[0];
    return {
      id: order.id,
      merchant_id: order.merchant_id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      notes: order.notes ? JSON.parse(order.notes) : {},
      status: order.status,
      created_at: order.created_at,
      updated_at: order.updated_at
    };
  }

  async getOrderById(orderId) {
    const result = await pool.query(
      `SELECT id, merchant_id, amount, currency, receipt, notes, status, created_at, updated_at
       FROM orders
       WHERE id = $1`,
      [orderId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const order = result.rows[0];
    return {
      id: order.id,
      merchant_id: order.merchant_id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      notes: order.notes ? JSON.parse(order.notes) : {},
      status: order.status,
      created_at: order.created_at,
      updated_at: order.updated_at
    };
  }
}

module.exports = new OrderService();
