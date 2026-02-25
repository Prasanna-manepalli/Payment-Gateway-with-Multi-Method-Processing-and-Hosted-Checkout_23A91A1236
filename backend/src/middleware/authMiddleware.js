const pool = require('../config/database');

const authenticateMerchant = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    const apiSecret = req.headers['x-api-secret'];

    if (!apiKey || !apiSecret) {
      return res.status(401).json({
        error: {
          code: 'AUTHENTICATION_ERROR',
          description: 'Invalid API credentials'
        }
      });
    }

    const result = await pool.query(
      'SELECT id, email, is_active FROM merchants WHERE api_key = $1 AND api_secret = $2',
      [apiKey, apiSecret]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({
        error: {
          code: 'AUTHENTICATION_ERROR',
          description: 'Invalid API credentials'
        }
      });
    }

    req.merchantId = result.rows[0].id;
    req.merchantEmail = result.rows[0].email;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        description: 'Invalid API credentials'
      }
    });
  }
};

module.exports = { authenticateMerchant };
