const crypto = require('crypto');

// Generate random alphanumeric string of specified length
const generateRandomString = (length) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Generate order ID: "order_" + 16 alphanumeric characters
const generateOrderId = () => {
  return 'order_' + generateRandomString(16);
};

// Generate payment ID: "pay_" + 16 alphanumeric characters
const generatePaymentId = () => {
  return 'pay_' + generateRandomString(16);
};

module.exports = {
  generateOrderId,
  generatePaymentId
};
