# Payment Gateway - Architecture & Implementation Guide

## System Overview

The payment gateway is a full-stack application with 4 main components:

```
┌─────────────────────────────────────────────────────────────────┐
│                     Docker Compose Network                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐  │
│  │ Frontend │    │ Checkout │    │   API    │    │   DB     │  │
│  │ :3000    │    │  :3001   │    │  :8000   │    │  :5432   │  │
│  │ (nginx)  │    │ (nginx)  │    │ (node)   │    │(postgres)│  │
│  └──┬───────┘    └──┬───────┘    └──┬───────┘    └──┬───────┘  │
│     │               │               │               │           │
│     └───────────────┴───────────────┴───────────────┘           │
│              All communicate internally                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Backend Architecture

### Express Application Flow

```
Request → Middleware → Authentication → Validation → Service → Database → Response
   ↓
Incoming HTTP Request
   ↓
CORS Middleware (app.use(cors()))
   ↓
JSON Parser (app.use(express.json()))
   ↓
Route Matching
   ├─ GET /health → healthRoutes
   ├─ POST/GET /api/v1/orders → orderRoutes (auth required)
   ├─ POST/GET /api/v1/payments → paymentRoutes (auth required)
   ├─ GET /api/v1/dashboard/* → paymentRoutes (auth required)
   └─ GET /api/v1/test/merchant → testRoutes (no auth)
   ↓
Authentication Middleware (if route requires auth)
   ├─ Extract X-Api-Key and X-Api-Secret from headers
   ├─ Query merchants table
   ├─ Verify match and is_active flag
   └─ Attach req.merchantId to request
   ↓
Controller Logic
   ├─ Parse request body
   ├─ Validate inputs
   ├─ Call service methods
   └─ Return response
   ↓
Service Layer
   ├─ Business logic
   ├─ Database queries
   ├─ Payment processing
   └─ Return data
   ↓
HTTP Response (JSON)
```

### Database Connection Pool

```javascript
// config/database.js
const pool = new Pool({
  connectionString: 'postgresql://gateway_user:gateway_pass@postgres:5432/payment_gateway'
});

// Used by all services
await pool.query(sql, [params]);
```

### Database Initialization

```javascript
// config/schema.js runs on startup
1. Create merchants table (if not exists)
2. Create orders table (if not exists)
3. Create payments table (if not exists)
4. Create required indexes
5. Seed test merchant (if not exists)
   └─ ID: 550e8400-e29b-41d4-a716-446655440000
   └─ Email: test@example.com
   └─ API Key: key_test_abc123
   └─ API Secret: secret_test_xyz789
```

### Services

#### ValidationService
```javascript
validateVPA(vpa)
  └─ Regex: /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/
  
validateCardNumber(cardNumber)
  └─ Luhn Algorithm:
     1. Clean: remove spaces and dashes
     2. Check: length 13-19 digits
     3. Apply: double every 2nd digit from right
     4. Subtract: 9 if doubled > 9
     5. Sum: all digits
     6. Valid if sum % 10 == 0

detectCardNetwork(cardNumber)
  ├─ Starts with 4 → Visa
  ├─ Starts with 51-55 → Mastercard
  ├─ Starts with 34 or 37 → Amex
  ├─ Starts with 60, 65, or 81-89 → RuPay
  └─ Otherwise → unknown

validateExpiry(month, year)
  ├─ Month: 1-12
  ├─ Year: support both 2-digit and 4-digit
  └─ Compare with current date
```

#### IdGeneratorService
```javascript
generateOrderId()
  └─ 'order_' + 16 random alphanumeric characters

generatePaymentId()
  └─ 'pay_' + 16 random alphanumeric characters

// Uses: ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789
```

#### OrderService
```javascript
createOrder(merchantId, orderData)
  ├─ Validate amount >= 100
  ├─ Generate order ID
  ├─ Insert into orders table
  └─ Return order details

getOrder(orderId, merchantId)
  ├─ Query orders table
  ├─ Verify merchant ownership
  └─ Return order details

getOrderById(orderId)
  ├─ Query without merchant check
  └─ Used for public endpoints
```

#### PaymentService
```javascript
createPayment(merchantId, paymentData)
  ├─ Verify order exists and belongs to merchant
  ├─ Validate payment method (upi or card)
  ├─ If UPI: validate VPA
  ├─ If Card: validate card (Luhn, expiry)
  ├─ Generate payment ID
  ├─ Insert payment with status='processing'
  ├─ Call processPaymentAsync() in background
  └─ Return payment with status='processing'

processPaymentAsync(paymentId, method, merchantId)
  ├─ Wait for delay (5-10s or TEST_PROCESSING_DELAY)
  ├─ Determine success/failure (90% UPI, 95% Card, or TEST_PAYMENT_SUCCESS)
  ├─ Update payment status to 'success' or 'failed'
  ├─ If failed: populate error_code and error_description
  └─ No callback or webhook (part of Deliverable 2)

getPayment(paymentId, merchantId)
  ├─ Query payments table
  ├─ Verify merchant ownership
  └─ Return full payment details

getAllPaymentsByMerchant(merchantId)
  ├─ Query all payments for merchant
  ├─ Order by created_at DESC
  └─ Used for dashboard

getPaymentStats(merchantId)
  ├─ Count total payments
  ├─ Sum total amount
  ├─ Count successful payments
  ├─ Sum successful amount
  └─ Used for dashboard statistics
```

---

## API Endpoints

### Route Hierarchy

```
/health                              (healthRoutes)
  GET: Check API and database status

/api/v1/orders                       (orderRoutes)
  POST: Create order (auth required)
  GET /{order_id}: Get order (auth required)
  GET /{order_id}/public: Get order (public, no auth)

/api/v1/payments                     (paymentRoutes)
  POST: Create payment (auth required)
  GET /{payment_id}: Get payment (auth required)
  POST /public: Create payment (public, no auth)
  GET /{payment_id}/public: Get payment (public, no auth)

/api/v1/dashboard/stats              (paymentRoutes)
  GET: Get statistics (auth required)

/api/v1/dashboard/payments           (paymentRoutes)
  GET: Get all payments (auth required)

/api/v1/test/merchant                (testRoutes)
  GET: Get test merchant info (no auth)
```

### Authentication Flow

```
Request with headers:
  X-Api-Key: key_test_abc123
  X-Api-Secret: secret_test_xyz789
         ↓
authenticateMerchant middleware
         ↓
Query: SELECT * FROM merchants 
       WHERE api_key = $1 AND api_secret = $2
         ↓
Verify result exists and is_active = true
         ↓
If valid:
  req.merchantId = merchant.id
  req.merchantEmail = merchant.email
  Call next()
         ↓
If invalid:
  Return 401 {error: {code: "AUTHENTICATION_ERROR", ...}}
```

---

## Database Schema Details

### Merchants
```sql
CREATE TABLE merchants (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  api_key VARCHAR(64) UNIQUE NOT NULL,
  api_secret VARCHAR(64) NOT NULL,
  webhook_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Test merchant auto-seeded:
INSERT INTO merchants VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'Test Merchant',
  'test@example.com',
  'key_test_abc123',
  'secret_test_xyz789',
  NULL,
  true,
  NOW(),
  NOW()
);
```

### Orders
```sql
CREATE TABLE orders (
  id VARCHAR(64) PRIMARY KEY,
  merchant_id UUID NOT NULL REFERENCES merchants(id),
  amount INTEGER NOT NULL CHECK (amount >= 100),
  currency VARCHAR(3) DEFAULT 'INR',
  receipt VARCHAR(255),
  notes JSONB,
  status VARCHAR(20) DEFAULT 'created',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_merchant_id ON orders(merchant_id);
```

### Payments
```sql
CREATE TABLE payments (
  id VARCHAR(64) PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL REFERENCES orders(id),
  merchant_id UUID NOT NULL REFERENCES merchants(id),
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  method VARCHAR(20) NOT NULL CHECK (method IN ('upi', 'card')),
  status VARCHAR(20) DEFAULT 'processing',
  vpa VARCHAR(255),
  card_network VARCHAR(20),
  card_last4 VARCHAR(4),
  error_code VARCHAR(50),
  error_description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_payments_status ON payments(status);
```

---

## Payment Processing Flow

### Timeline

```
User clicks "Pay" button
         ↓ (HTTP POST to /api/v1/payments)
API Server
  ├─ Validate input
  ├─ Create payment record with status='processing'
  ├─ Return 201 response immediately with payment_id
  └─ Start async processing in background
         ↓
User sees "Processing payment..." spinner
         ↓ (JavaScript polling)
Browser polls GET /api/v1/payments/{payment_id}/public every 2 seconds
         ↓
After 5-10 seconds (or TEST_PROCESSING_DELAY)
         ↓
Backend updates payment status:
  ├─ If success: status = 'success'
  └─ If failure: status = 'failed', error_code = '...', error_description = '...'
         ↓
Next polling request returns updated status
         ↓
Browser stops polling and shows success/error page
```

### Async Processing Implementation

```javascript
// In paymentService.createPayment():
this.processPaymentAsync(paymentId, method, merchantId);
// Returns immediately without waiting

// In paymentService.processPaymentAsync():
await new Promise(resolve => setTimeout(resolve, processingDelay));
// Simulate bank processing

let isSuccess = Math.random() < successRate;
// Randomly determine outcome

await pool.query('UPDATE payments SET status = ...', [status, ...]);
// Persist result to database
```

---

## Frontend Architecture

### React Components Structure

```
App.jsx
  ├─ Router setup
  └─ Routes:
      ├─ /login → Login.jsx
      ├─ /dashboard → Dashboard.jsx
      └─ /dashboard/transactions → Transactions.jsx
```

### Login Flow

```
User visits http://localhost:3000/login
         ↓
Login.jsx renders form
  ├─ Email input (data-testid="email-input")
  ├─ Password input (data-testid="password-input")
  └─ Login button (data-testid="login-button")
         ↓
User enters:
  └─ Email: test@example.com
  └─ Password: (any value)
         ↓
User clicks Login
         ↓
JavaScript:
  ├─ Validates email === 'test@example.com'
  ├─ Stores in localStorage:
  │  ├─ userEmail
  │  ├─ apiKey = 'key_test_abc123'
  │  └─ apiSecret = 'secret_test_xyz789'
  └─ Redirects to /dashboard
```

### Dashboard Flow

```
User at http://localhost:3000/dashboard
         ↓
Dashboard.jsx mounts
         ↓
useEffect calls fetchStats():
  ├─ Fetch /api/v1/dashboard/stats
  │  └─ Headers: X-Api-Key, X-Api-Secret from localStorage
  └─ Parse response: total_transactions, total_amount, success_rate
         ↓
Render displays:
  ├─ API Credentials (from localStorage)
  │  ├─ api_key: key_test_abc123
  │  └─ api_secret: secret_test_xyz789
  └─ Statistics (from API response)
     ├─ Total Transactions: count
     ├─ Total Amount: ₹XXXXX.XX (formatted)
     └─ Success Rate: XX%
```

### Transactions Flow

```
User at http://localhost:3000/dashboard/transactions
         ↓
Transactions.jsx mounts
         ↓
useEffect calls fetchTransactions():
  ├─ Fetch /api/v1/dashboard/payments
  │  └─ Headers: X-Api-Key, X-Api-Secret
  └─ Parse response: array of payment objects
         ↓
Render displays table:
  └─ For each payment:
     ├─ payment_id (pay_XXXXXXXXXXXXXXXX)
     ├─ order_id (order_XXXXXXXXXXXXXXXX)
     ├─ amount (₹XXXXX.XX)
     ├─ method (upi or card)
     ├─ status (success, failed, processing)
     └─ created_at (YYYY-MM-DD HH:MM:SS)
```

---

## Checkout Page Flow

### Initialization

```
User visits http://localhost:3001/checkout?order_id=order_123
         ↓
Checkout.jsx extracts orderId from URL params
         ↓
useEffect calls fetchOrder(orderId):
  ├─ Fetch /api/v1/orders/{order_id}/public (no auth)
  └─ Stores order data (amount, currency, status)
         ↓
Page renders with order details:
  ├─ Amount: ₹500.00 (converted from paise)
  ├─ Order ID: order_123
  └─ Currency: INR
         ↓
Payment method selection buttons visible:
  ├─ UPI button (data-testid="method-upi")
  └─ Card button (data-testid="method-card")
```

### UPI Payment

```
User clicks UPI button
         ↓
setPaymentMethod('upi')
         ↓
Render UPI form:
  ├─ VPA input (data-testid="vpa-input")
  │  └─ Accepts: user@paytm
  └─ Pay button (data-testid="pay-button")
         ↓
User enters VPA and clicks Pay
         ↓
handleUPISubmit():
  ├─ POST /api/v1/payments/public
  ├─ Body: {order_id, method: 'upi', vpa}
  ├─ No auth headers
  └─ Get payment_id from response
         ↓
setProcessingPayment(true)
         ↓
Display: "Processing payment..." with spinner
         ↓
pollPaymentStatus(payment_id):
  ├─ Loop:
  │  ├─ Wait 2 seconds
  │  ├─ GET /api/v1/payments/{payment_id}/public
  │  └─ Check status
  │      ├─ If 'processing': continue loop
  │      ├─ If 'success': show success state
  │      └─ If 'failed': show error state
  └─ Max 30 attempts (60 seconds)
```

### Card Payment

```
User clicks Card button
         ↓
Render Card form:
  ├─ Card Number input (data-testid="card-number-input")
  ├─ Expiry input (data-testid="expiry-input", format: MM/YY)
  ├─ CVV input (data-testid="cvv-input")
  ├─ Cardholder Name input (data-testid="cardholder-name-input")
  └─ Pay button (data-testid="pay-button")
         ↓
User fills form:
  ├─ Card: 4111111111111111
  ├─ Expiry: 12/25 (parsed to month=12, year=2025)
  ├─ CVV: 123
  └─ Name: John Doe
         ↓
handleCardSubmit():
  ├─ Parse expiry into month and year
  ├─ POST /api/v1/payments/public
  ├─ Body: {order_id, method: 'card', card: {...}}
  └─ Get payment_id from response
         ↓
Same as UPI from here:
  ├─ Show processing spinner
  ├─ Poll payment status
  └─ Show success or error
```

### Success State

```
Payment status updates to 'success'
         ↓
Display success page:
  ├─ Heading: "Payment Successful!"
  ├─ Icon: ✓
  ├─ Payment ID: pay_XXXXXXXXXXXXXXXX
  ├─ Message: "Your payment has been processed successfully"
  └─ Button: "Make Another Payment"
         ↓
User can click button to restart flow
```

### Error State

```
Payment status updates to 'failed'
         ↓
Display error page:
  ├─ Heading: "Payment Failed"
  ├─ Icon: ✗
  ├─ Error Message: (from error_description)
  └─ Button: "Try Again" (data-testid="retry-button")
         ↓
User clicks Retry:
  ├─ Reset form
  ├─ Go back to payment method selection
  └─ Can try again or select different method
```

---

## Docker Compose Setup

### Service Definitions

```yaml
postgres:
  image: postgres:15-alpine
  container_name: pg_gateway
  ports: 5432
  volumes: postgres_data (persistent)
  healthcheck: pg_isready check every 10s

api:
  build: ./backend (Dockerfile)
  container_name: gateway_api
  ports: 8000
  env: DATABASE_URL, PORT, TEST_MODE, etc.
  depends_on: postgres (service_healthy)

dashboard:
  build: ./frontend (Dockerfile with nginx)
  container_name: gateway_dashboard
  ports: 3000
  depends_on: api

checkout:
  build: ./checkout-page (Dockerfile with nginx)
  container_name: gateway_checkout
  ports: 3001
  depends_on: api
```

### Build Process

```
Backend:
  FROM node:18-alpine
  COPY package.json → npm install
  COPY src → /app/src
  CMD npm start

Frontend & Checkout:
  Stage 1 (Builder):
    FROM node:18-alpine
    npm install
    npm run build → optimized bundle
  Stage 2 (Runtime):
    FROM nginx:alpine
    COPY built files → /usr/share/nginx/html
    COPY nginx.conf → /etc/nginx/conf.d
    CMD nginx
```

### Nginx Configuration

```nginx
location / {
  try_files $uri $uri/ /index.html;  # React routing
}

location /api/ {
  proxy_pass http://api:8000;         # Proxy to backend
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://gateway_user:gateway_pass@postgres:5432/payment_gateway
PORT=8000

# Success Rates (0.0 to 1.0)
UPI_SUCCESS_RATE=0.90          # 90% success for UPI
CARD_SUCCESS_RATE=0.95         # 95% success for cards

# Processing Delay
PROCESSING_DELAY_MIN=5000      # Minimum 5 seconds
PROCESSING_DELAY_MAX=10000     # Maximum 10 seconds

# Test Mode (for automated evaluation)
TEST_MODE=false                # Enable deterministic behavior
TEST_PAYMENT_SUCCESS=true      # Force success (if TEST_MODE=true)
TEST_PROCESSING_DELAY=1000     # Fixed 1 second delay
```

---

## Error Handling

### Error Code Mapping

```javascript
AUTHENTICATION_ERROR
  ├─ Missing X-Api-Key or X-Api-Secret
  ├─ Invalid credentials
  ├─ Merchant not active
  └─ HTTP 401

BAD_REQUEST_ERROR
  ├─ Amount < 100
  ├─ Missing required fields
  ├─ Order doesn't belong to merchant
  └─ HTTP 400

NOT_FOUND_ERROR
  ├─ Order not found
  ├─ Payment not found
  ├─ Test merchant not found
  └─ HTTP 404

INVALID_VPA
  ├─ VPA doesn't match pattern
  └─ HTTP 400

INVALID_CARD
  ├─ Card fails Luhn algorithm
  ├─ Card number length invalid
  └─ HTTP 400

EXPIRED_CARD
  ├─ Expiry date is in the past
  └─ HTTP 400
```

---

## Testing Strategy

### Unit Tests (implicit in implementation)
- VPA validation regex patterns
- Luhn algorithm correctness
- Card network detection
- ID generation uniqueness
- Date validation logic

### Integration Tests
- Database initialization
- Test merchant seeding
- Order creation flow
- Payment creation flow
- Payment status updates
- Statistics calculation

### End-to-End Tests
- Dashboard login → credentials display
- Order creation → checkout flow → payment
- UPI path: method selection → form → processing → success
- Card path: method selection → form → processing → success
- Error handling: validation errors, payment failures
- Test mode: deterministic outcomes

---

## Security Considerations

1. **Card Data**
   - Never store full card number
   - Never store CVV
   - Only store last 4 digits
   - Validate Luhn before processing

2. **Authentication**
   - Check API key and secret on every protected request
   - Verify merchant is active
   - Return 401 for any auth failure

3. **Authorization**
   - Verify order belongs to authenticated merchant
   - Don't expose data across merchants

4. **SQL Injection**
   - Use parameterized queries with pool.query(sql, [params])
   - Never concatenate SQL strings

5. **CORS**
   - Frontend and checkout on different domains/ports
   - API allows CORS requests (app.use(cors()))

---

## Performance Optimization

1. **Database Indexes**
   - merchant_id on orders table (frequent merchant queries)
   - order_id on payments table (frequent lookup)
   - status on payments table (status-based queries)

2. **Async Processing**
   - Payment processing doesn't block API response
   - Client polls for status instead of waiting
   - Reduces API load

3. **Connection Pooling**
   - PostgreSQL pool reuses connections
   - Configurable pool size

4. **Frontend Optimization**
   - React builds to static files served by nginx
   - Nginx serves with proper caching headers
   - Separate nginx instances reduce API load
