# Payment Gateway - Deployment Checklist

Use this checklist to verify everything is working before submitting.

## Pre-Deployment Verification

### ✅ File Structure
- [ ] Backend folder exists with src/ directory
- [ ] Frontend folder exists with public/ and src/
- [ ] Checkout-page folder exists with public/ and src/
- [ ] docker-compose.yml exists in root
- [ ] .env and .env.example exist in root
- [ ] README.md exists with documentation
- [ ] All Dockerfiles are present (backend, frontend, checkout-page)

### ✅ Backend Files
- [ ] src/index.js (main entry point)
- [ ] package.json with dependencies (express, pg, uuid, dotenv, cors)
- [ ] src/config/database.js (database connection)
- [ ] src/config/schema.js (database initialization & seeding)
- [ ] src/middleware/authMiddleware.js (authentication)
- [ ] src/services/validationService.js (VPA, Luhn, network detection, expiry)
- [ ] src/services/idGeneratorService.js (ID generation)
- [ ] src/services/orderService.js (order business logic)
- [ ] src/services/paymentService.js (payment processing & async)
- [ ] src/routes/healthRoutes.js (GET /health)
- [ ] src/routes/orderRoutes.js (order endpoints)
- [ ] src/routes/paymentRoutes.js (payment endpoints + dashboard)
- [ ] src/routes/testRoutes.js (test endpoints)

### ✅ Frontend Files
- [ ] public/index.html
- [ ] package.json with react dependencies
- [ ] src/index.jsx (entry point)
- [ ] src/App.jsx (routing)
- [ ] src/App.css
- [ ] src/index.css
- [ ] src/pages/Login.jsx with data-testid="login-form", data-testid="email-input", data-testid="password-input", data-testid="login-button"
- [ ] src/pages/Login.css
- [ ] src/pages/Dashboard.jsx with all required data-testid attributes
- [ ] src/pages/Dashboard.css
- [ ] src/pages/Transactions.jsx with table data-testid attributes
- [ ] src/pages/Transactions.css
- [ ] nginx.conf (proxy to API)

### ✅ Checkout-Page Files
- [ ] public/index.html
- [ ] package.json
- [ ] src/index.jsx
- [ ] src/App.jsx
- [ ] src/App.css
- [ ] src/index.css
- [ ] src/pages/Checkout.jsx with all order summary, payment method, and form data-testid attributes
- [ ] src/pages/Checkout.css
- [ ] nginx.conf

---

## Port Configuration

- [ ] PostgreSQL: 5432
- [ ] API: 8000
- [ ] Dashboard: 3000
- [ ] Checkout: 3001

---

## Database Schema Verification

Run the following after `docker-compose up -d`:

```bash
# Check merchants table
docker exec pg_gateway psql -U gateway_user -d payment_gateway -c "\d merchants"

# Check orders table
docker exec pg_gateway psql -U gateway_user -d payment_gateway -c "\d orders"

# Check payments table
docker exec pg_gateway psql -U gateway_user -d payment_gateway -c "\d payments"

# Verify test merchant
docker exec pg_gateway psql -U gateway_user -d payment_gateway -c "SELECT id, email, api_key FROM merchants WHERE email = 'test@example.com';"
```

Expected test merchant:
- id: 550e8400-e29b-41d4-a716-446655440000
- email: test@example.com
- api_key: key_test_abc123

---

## API Endpoint Verification

### ✅ Health Check
```bash
curl http://localhost:8000/health
```
Expected: HTTP 200 with status: "healthy", database: "connected"

### ✅ Test Merchant
```bash
curl http://localhost:8000/api/v1/test/merchant
```
Expected: HTTP 200 with test merchant details and seeded: true

### ✅ Create Order (Authentication Required)
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000, "currency": "INR"}'
```
Expected: HTTP 201 with order_id matching pattern: order_[a-zA-Z0-9]{16}

### ✅ Missing Authentication
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}'
```
Expected: HTTP 401 with error code: "AUTHENTICATION_ERROR"

### ✅ Invalid Amount
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50}'
```
Expected: HTTP 400 with error code: "BAD_REQUEST_ERROR", description: "amount must be at least 100"

### ✅ Get Order
```bash
curl -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  http://localhost:8000/api/v1/orders/{order_id}
```
Expected: HTTP 200 with order details

### ✅ Get Non-Existent Order
```bash
curl -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  http://localhost:8000/api/v1/orders/order_nonexistent123
```
Expected: HTTP 404 with error code: "NOT_FOUND_ERROR"

---

## Payment Validation Verification

### ✅ Valid VPA
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "upi",
    "vpa": "user@paytm"
  }'
```
Expected: HTTP 201 (after 5-10 second processing delay)

### ✅ Invalid VPA
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "upi",
    "vpa": "user @paytm"
  }'
```
Expected: HTTP 400 with error code: "INVALID_VPA"

### ✅ Valid Card (Luhn)
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "card",
    "card": {
      "number": "4111111111111111",
      "expiry_month": "12",
      "expiry_year": "2025",
      "cvv": "123",
      "holder_name": "John Doe"
    }
  }'
```
Expected: HTTP 201, card_network: "visa", card_last4: "1111"

### ✅ Invalid Card (Luhn Fails)
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "card",
    "card": {
      "number": "4111111111111112",
      "expiry_month": "12",
      "expiry_year": "2025",
      "cvv": "123",
      "holder_name": "John Doe"
    }
  }'
```
Expected: HTTP 400 with error code: "INVALID_CARD"

### ✅ Expired Card
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "card",
    "card": {
      "number": "4111111111111111",
      "expiry_month": "12",
      "expiry_year": "2020",
      "cvv": "123",
      "holder_name": "John Doe"
    }
  }'
```
Expected: HTTP 400 with error code: "EXPIRED_CARD"

### ✅ Card Network Detection
Test each network:
- Visa (4xxx): card_network: "visa"
- Mastercard (51-55xx): card_network: "mastercard"
- Amex (34xx, 37xx): card_network: "amex"
- RuPay (60xx, 65xx, 81-89xx): card_network: "rupay"

---

## Frontend Verification

### ✅ Dashboard Login
1. Open http://localhost:3000/login
2. Enter email: test@example.com
3. Enter password: (any value)
4. Click login button
5. Should redirect to /dashboard showing API credentials

### ✅ Dashboard Page
1. Should display API Key: key_test_abc123
2. Should display API Secret: secret_test_xyz789
3. Should show stats: total-transactions, total-amount, success-rate
4. Should have link to Transactions page

### ✅ Transactions Page
1. Open http://localhost:3000/dashboard/transactions
2. Should display table with columns: Payment ID, Order ID, Amount, Method, Status, Created
3. Each row should have data-testid="transaction-row" with data-payment-id attribute

---

## Checkout Page Verification

### ✅ Order Loading
1. Create order via API: `curl -X POST ... /api/v1/orders`
2. Copy order_id from response
3. Open `http://localhost:3001/checkout?order_id={order_id}`
4. Should display order amount and order ID

### ✅ Payment Method Selection
1. Should show UPI and Card buttons
2. Clicking UPI should show UPI form
3. Clicking Card should show Card form

### ✅ UPI Payment Flow
1. Click UPI button
2. Enter VPA: user@paytm
3. Click Pay button
4. Should show "Processing payment..." spinner
5. After 1-10 seconds, should show success page with payment ID

### ✅ Card Payment Flow
1. Click Card button
2. Enter card details:
   - Card Number: 4111111111111111
   - Expiry: 12/25
   - CVV: 123
   - Cardholder Name: John Doe
3. Click Pay button
4. Should show processing spinner
5. After 1-10 seconds, should show success page

### ✅ Payment Failure
1. Set TEST_MODE=true and TEST_PAYMENT_SUCCESS=false in .env
2. Restart services: `docker-compose down && docker-compose up -d`
3. Create payment via checkout
4. Should show error state with error message and retry button
5. Click retry button to go back to payment method selection

---

## Test Mode Verification

### ✅ Enable Test Mode
Edit .env:
```
TEST_MODE=true
TEST_PAYMENT_SUCCESS=true
TEST_PROCESSING_DELAY=1000
```

Restart:
```bash
docker-compose down
docker-compose up -d
```

### ✅ Deterministic Success
- All payments should succeed
- Should take exactly 1 second

### ✅ Deterministic Failure
Change TEST_PAYMENT_SUCCESS=false and restart
- All payments should fail
- error_code and error_description should be populated

---

## Docker Verification

### ✅ All Services Running
```bash
docker-compose ps
```
Expected:
- pg_gateway: running
- gateway_api: running
- gateway_dashboard: running
- gateway_checkout: running

### ✅ No Error Logs
```bash
docker-compose logs
```
Should not show any ERROR messages

### ✅ Health Check Pass
```bash
docker-compose ps
```
API should show status "running" (not restarting)

---

## Data Format Verification

### ✅ IDs Format
- Order ID: order_[16 alphanumeric]
- Payment ID: pay_[16 alphanumeric]

### ✅ Amount Format
- Stored in database: paise (integer)
- Displayed: ₹XXX.XX (formatted)
- Example: 50000 paise = ₹500.00

### ✅ Dates Format
- Database: ISO 8601 (2024-01-15T10:30:00Z)
- Dashboard: YYYY-MM-DD HH:MM:SS

### ✅ Status Values
- Order status: "created"
- Payment status: "processing" → "success" or "failed"
- Never shows "created" for payments

---

## Security Verification

### ✅ No Full Card Numbers Stored
```bash
docker exec pg_gateway psql -U gateway_user -d payment_gateway \
  -c "SELECT card_last4, card_number, cvv FROM payments LIMIT 1;"
```
Expected:
- card_last4: "1111" (only last 4 digits)
- card_number: NULL (never stored)
- cvv: NULL (never stored)

### ✅ API Key Validation
Missing auth should return 401:
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}'
```

---

## Final Checklist

Before submission, verify:

- [ ] `docker-compose up -d` starts all 4 services successfully
- [ ] `curl http://localhost:8000/health` returns HTTP 200
- [ ] Test merchant is seeded and accessible
- [ ] Dashboard login works with test credentials
- [ ] Dashboard displays correct API credentials
- [ ] Transactions page shows payment history
- [ ] Checkout page loads orders correctly
- [ ] UPI payment form works end-to-end
- [ ] Card payment form works end-to-end
- [ ] Payment validation catches invalid inputs
- [ ] Success and error states display correctly
- [ ] All data-testid attributes are present
- [ ] No card numbers or CVV stored in database
- [ ] Error codes match specification exactly
- [ ] Test mode works for deterministic testing
- [ ] Database schema matches specification (IDs, constraints, indexes)
- [ ] No console errors in browser
- [ ] No error logs in docker-compose logs

---

## Stopping & Restarting

```bash
# Stop services (preserve data)
docker-compose down

# Stop and remove all data
docker-compose down -v

# Restart services
docker-compose up -d

# View logs
docker-compose logs -f api
docker-compose logs -f postgres
docker-compose logs -f dashboard
docker-compose logs -f checkout
```

---

## Submission Requirements

The following must be true for successful evaluation:

1. ✅ Single command `docker-compose up -d` starts everything
2. ✅ All 4 services running on correct ports
3. ✅ Database auto-initialized with correct schema
4. ✅ Test merchant auto-seeded
5. ✅ All API endpoints implemented with exact specifications
6. ✅ All validations implemented (VPA, Luhn, network detection, expiry)
7. ✅ All data-testid attributes present in frontend
8. ✅ Payment processing with correct status transitions
9. ✅ Dashboard with correct statistics calculations
10. ✅ Checkout page with complete payment flow
11. ✅ Error codes match specification exactly
12. ✅ Test mode enables deterministic testing
13. ✅ No full card numbers or CVV stored anywhere
14. ✅ No hardcoded ports or connection strings (all from env)

---

Good luck with your submission! 🚀
