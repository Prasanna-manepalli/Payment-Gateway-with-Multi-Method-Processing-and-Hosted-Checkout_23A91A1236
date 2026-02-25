# Payment Gateway - Data-TestID Reference

This document lists all data-testid attributes used in the application for automated testing.

## Login Page (`/login`)

```html
<form data-testid="login-form">
  <input data-testid="email-input" type="email" placeholder="Email" />
  <input data-testid="password-input" type="password" placeholder="Password" />
  <button data-testid="login-button">Login</button>
</form>
```

**Credentials:**
- Email: test@example.com
- Password: (any value)

---

## Dashboard Page (`/dashboard`)

### API Credentials Section
```html
<div data-testid="dashboard">
  <div data-testid="api-credentials">
    <div>
      <label>API Key</label>
      <span data-testid="api-key">key_test_abc123</span>
    </div>
    <div>
      <label>API Secret</label>
      <span data-testid="api-secret">secret_test_xyz789</span>
    </div>
  </div>
```

### Statistics Section
```html
  <div data-testid="stats-container">
    <div data-testid="total-transactions">100</div>
    <div data-testid="total-amount">₹5,00,000</div>
    <div data-testid="success-rate">95%</div>
  </div>
</div>
```

**Values Calculated From Database:**
- `total-transactions`: Count of all payments
- `total-amount`: Sum of all payment amounts (formatted as ₹XXXX.XX)
- `success-rate`: (successful_payments / total_payments) × 100

---

## Transactions Page (`/dashboard/transactions`)

### Table Structure
```html
<table data-testid="transactions-table">
  <thead>
    <tr>
      <th>Payment ID</th>
      <th>Order ID</th>
      <th>Amount</th>
      <th>Method</th>
      <th>Status</th>
      <th>Created</th>
    </tr>
  </thead>
  <tbody>
    <tr data-testid="transaction-row" data-payment-id="pay_123">
      <td data-testid="payment-id">pay_123</td>
      <td data-testid="order-id">order_456</td>
      <td data-testid="amount">₹500.00</td>
      <td data-testid="method">upi</td>
      <td data-testid="status">success</td>
      <td data-testid="created-at">2024-01-15 10:31:00</td>
    </tr>
  </tbody>
</table>
```

**Format Details:**
- `payment-id`: Format: pay_XXXXXXXXXXXXXXXX (16 alphanumeric chars)
- `order-id`: Format: order_XXXXXXXXXXXXXXXX (16 alphanumeric chars)
- `amount`: Formatted currency (₹XXXX.XX)
- `method`: Lowercase ("upi" or "card")
- `status`: Lowercase ("success", "failed", or "processing")
- `created-at`: Format: YYYY-MM-DD HH:MM:SS

---

## Checkout Page (`/checkout?order_id=xxx`)

### Container & Order Summary
```html
<div data-testid="checkout-container">
  <div data-testid="order-summary">
    <h2>Complete Payment</h2>
    <div>
      <span>Amount:</span>
      <span data-testid="order-amount">₹500.00</span>
    </div>
    <div>
      <span>Order ID:</span>
      <span data-testid="order-id">order_123</span>
    </div>
  </div>
```

**Format Details:**
- `order-amount`: Formatted as ₹XXX.XX (converted from paise)
- `order-id`: Must match URL parameter

### Payment Method Selection
```html
  <div data-testid="payment-methods">
    <button data-testid="method-upi" data-method="upi">
      UPI
    </button>
    <button data-testid="method-card" data-method="card">
      Card
    </button>
  </div>
```

### UPI Payment Form
```html
  <form data-testid="upi-form" style="display:none">
    <input data-testid="vpa-input" placeholder="username@bank" type="text" />
    <button data-testid="pay-button" type="submit">Pay ₹500</button>
  </form>
```

**Input Format:**
- `vpa-input`: Pattern: username@bank (e.g., user@paytm)

### Card Payment Form
```html
  <form data-testid="card-form" style="display:none">
    <input data-testid="card-number-input" placeholder="Card Number" type="text" />
    <input data-testid="expiry-input" placeholder="MM/YY" type="text" />
    <input data-testid="cvv-input" placeholder="CVV" type="text" />
    <input data-testid="cardholder-name-input" placeholder="Name on Card" type="text" />
    <button data-testid="pay-button" type="submit">Pay ₹500</button>
  </form>
```

**Input Formats:**
- `card-number-input`: 16 digits (e.g., 4111111111111111)
- `expiry-input`: MM/YY format (e.g., 12/25)
- `cvv-input`: 3-4 digits
- `cardholder-name-input`: Text (e.g., John Doe)

### Processing State
```html
  <div data-testid="processing-state" style="display:none">
    <div class="spinner"></div>
    <span data-testid="processing-message">Processing payment...</span>
  </div>
```

### Success State
```html
  <div data-testid="success-state" style="display:none">
    <h2>Payment Successful!</h2>
    <div>
      <span>Payment ID:</span>
      <span data-testid="payment-id">pay_123</span>
    </div>
    <span data-testid="success-message">
      Your payment has been processed successfully
    </span>
  </div>
```

**Format Details:**
- `payment-id`: Format: pay_XXXXXXXXXXXXXXXX
- `success-message`: Exact message expected

### Error State
```html
  <div data-testid="error-state" style="display:none">
    <h2>Payment Failed</h2>
    <span data-testid="error-message">Payment could not be processed</span>
    <button data-testid="retry-button">Try Again</button>
  </div>
</div>
```

**Format Details:**
- `error-message`: Description of error (returned from API)
- `retry-button`: Resets form for another attempt

---

## API Test Endpoints

### Get Test Merchant
```
GET /api/v1/test/merchant
```

Response:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "test@example.com",
  "api_key": "key_test_abc123",
  "seeded": true
}
```

---

## Payment Flow

### 1. Create Order
```bash
POST /api/v1/orders
Headers:
  X-Api-Key: key_test_abc123
  X-Api-Secret: secret_test_xyz789

Response: order_id (format: order_XXXXXXXXXXXXXXXX)
```

### 2. Checkout Page
```
URL: http://localhost:3001/checkout?order_id={order_id}
Select Method → Fill Form → Submit → Wait (1-10 seconds) → Result
```

### 3. Status Polling
After payment creation, the checkout page polls:
```
GET /api/v1/payments/{payment_id}/public
Every 2 seconds until status is "success" or "failed"
```

---

## Element Visibility States

### Login Page
- Always visible: login-form, email-input, password-input, login-button

### Dashboard Page
- Always visible: api-credentials, api-key, api-secret, stats-container
- stats elements show actual data from database

### Checkout Page

**Initial State:**
- order-summary: visible
- payment-methods: visible
- upi-form: hidden
- card-form: hidden
- processing-state: hidden
- success-state: hidden
- error-state: hidden

**After Selecting UPI:**
- order-summary: visible
- payment-methods: hidden
- upi-form: visible
- card-form: hidden
- processing-state: hidden
- success-state: hidden
- error-state: hidden

**During Processing:**
- order-summary: hidden
- payment-methods: hidden
- upi-form: hidden
- card-form: hidden
- processing-state: visible
- success-state: hidden
- error-state: hidden

**After Success:**
- order-summary: hidden
- payment-methods: hidden
- upi-form: hidden
- card-form: hidden
- processing-state: hidden
- success-state: visible
- error-state: hidden

**After Failure:**
- order-summary: hidden
- payment-methods: hidden
- upi-form: hidden
- card-form: hidden
- processing-state: hidden
- success-state: hidden
- error-state: visible

---

## Testing Checklist

- [ ] All data-testid attributes present in frontend
- [ ] Login form accepts credentials
- [ ] Dashboard displays correct API credentials
- [ ] Dashboard stats update after payments
- [ ] Transactions table displays all payments
- [ ] Checkout page loads with correct order details
- [ ] UPI form visible when UPI selected
- [ ] Card form visible when Card selected
- [ ] Processing state shows during payment
- [ ] Success state shows after successful payment
- [ ] Error state shows after failed payment
- [ ] Retry button works from error state
- [ ] Payment IDs follow format: pay_XXXXXXXXXXXXXXXX
- [ ] Order IDs follow format: order_XXXXXXXXXXXXXXXX
- [ ] Amounts formatted as ₹XXX.XX
- [ ] Dates formatted as YYYY-MM-DD HH:MM:SS
- [ ] Statuses in lowercase (success, failed, processing)
- [ ] Methods in lowercase (upi, card)
