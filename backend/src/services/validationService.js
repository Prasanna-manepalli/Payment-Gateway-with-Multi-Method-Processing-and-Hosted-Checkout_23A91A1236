// VPA Validation
const validateVPA = (vpa) => {
  const vpaPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
  return vpaPattern.test(vpa);
};

// Luhn Algorithm for card validation
const validateCardNumber = (cardNumber) => {
  // Remove spaces and dashes
  const cleanedNumber = cardNumber.replace(/\s|-/g, '');

  // Check if only digits and valid length
  if (!/^\d{13,19}$/.test(cleanedNumber)) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  // Process from right to left
  for (let i = cleanedNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanedNumber[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
};

// Card Network Detection
const detectCardNetwork = (cardNumber) => {
  const cleanedNumber = cardNumber.replace(/\s|-/g, '');

  if (/^4/.test(cleanedNumber)) {
    return 'visa';
  } else if (/^5[1-5]/.test(cleanedNumber)) {
    return 'mastercard';
  } else if (/^3[47]/.test(cleanedNumber)) {
    return 'amex';
  } else if (/^(60|65|8[1-9])/.test(cleanedNumber)) {
    return 'rupay';
  }

  return 'unknown';
};

// Expiry Validation
const validateExpiry = (expiryMonth, expiryYear) => {
  const month = parseInt(expiryMonth, 10);
  const year = parseInt(expiryYear, 10);

  // Validate month
  if (month < 1 || month > 12) {
    return false;
  }

  // Handle 2-digit year (e.g., 25 = 2025)
  let fullYear = year;
  if (year < 100) {
    fullYear = 2000 + year;
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Check if expiry is in the future or current month
  if (fullYear > currentYear) {
    return true;
  } else if (fullYear === currentYear && month >= currentMonth) {
    return true;
  }

  return false;
};

module.exports = {
  validateVPA,
  validateCardNumber,
  detectCardNetwork,
  validateExpiry
};
