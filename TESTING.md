# Payment Gateway - Quick Testing Guide

This guide helps you verify that your payment gateway is working correctly.

## Phase 1: Startup Verification

### 1. Start the application
```bash
docker-compose up -d
```

### 2. Verify all services are running
```bash
docker-compose ps
```

Expected output should show 4 services running:
- pg_gateway (PostgreSQL)
- gateway_api (API Server)
- gateway_dashboard (Frontend)
- gateway_checkout (Checkout Page)

### 3. Check Health Endpoint
```bash
curl http://localhost:8000/health
```

Expected response (HTTP 200):
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 4. Verify Test Merchant
```bash
curl http://localhost:8000/api/v1/test/merchant
```

Expected response (HTTP 200):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "test@example.com",
  "api_key": "key_test_abc123",
  "seeded": true
}
```

## Phase 2: API Testing

### Test Credentials
```
API Key: key_test_abc123
API Secret: secret_test_xyz789
```

### Create an Order
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50000,
    "currency": "INR",
    "receipt": "receipt_test_001"
  }'
```

Save the `order_id` from the response (should look like: `order_xxxxxxxxxxxxxxxxxx`)

### Get Order Details
```bash
curl -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  http://localhost:8000/api/v1/orders/{order_id}
```

### Create UPI Payment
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

Replace `{order_id}` with the order ID from step 1.
Save the `payment_id` from the response.

### Create Card Payment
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

### Get Payment Status
```bash
curl -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  http://localhost:8000/api/v1/payments/{payment_id}
```

Wait 5-10 seconds (or 1 second in test mode), then run again to see status update from "processing" to "success" or "failed".

## Phase 3: Dashboard Testing

### Dashboard Access
1. Open http://localhost:3000/login
2. Enter:
   - Email: test@example.com
   - Password: (any password)
3. Click Login
4. You should see:
   - API Credentials: key_test_abc123 and secret_test_xyz789
   - Statistics: Total Transactions, Total Amount, Success Rate
5. Click "Transactions" to see transaction history

## Phase 4: Checkout Page Testing

### Access Checkout
1. Create an order using the API (see Phase 2)
2. Open: http://localhost:3001/checkout?order_id={order_id}
3. Replace {order_id} with your order ID

### Complete UPI Payment
1. Click "UPI" button
2. Enter VPA: user@paytm
3. Click "Pay ₹500.00"
4. Wait for processing (1-10 seconds)
5. See success or failure message

### Complete Card Payment
1. Click "Card" button
2. Enter:
   - Card Number: 4111111111111111
   - Expiry: 12/25
   - CVV: 123
   - Cardholder Name: John Doe
3. Click "Pay ₹500.00"
4. Wait for processing
5. See result

## Phase 5: Validation Testing

### Test VPA Validation
Valid VPA examples:
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "{order_id}",
    "method": "upi",
    "vpa": "john.doe@okhdfcbank"
  }'
```

Invalid VPA (should return 400 with INVALID_VPA error):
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

### Test Card Validation
Invalid card number (should return 400 with INVALID_CARD error):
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

Expired card (should return 400 with EXPIRED_CARD error):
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

## Phase 6: Test Mode Verification

### Enable Test Mode for Deterministic Results
```bash
# Update .env file
TEST_MODE=true
TEST_PAYMENT_SUCCESS=true
TEST_PROCESSING_DELAY=1000
```

```bash
# Restart services
docker-compose down
docker-compose up -d
```

Now payments should:
- Always succeed (if TEST_PAYMENT_SUCCESS=true)
- Take exactly 1 second (TEST_PROCESSING_DELAY=1000)

### Test Payment Failure
```bash
# Update .env file
TEST_MODE=true
TEST_PAYMENT_SUCCESS=false
TEST_PROCESSING_DELAY=1000
```

```bash
# Restart services
docker-compose down
docker-compose up -d
```

Now payments should:
- Always fail
- Populate error_code and error_description

## Troubleshooting

### API Returns 401 - Authentication Error
- Verify headers are exactly:
  - `X-Api-Key: key_test_abc123`
  - `X-Api-Secret: secret_test_xyz789`
- Note: Headers are case-insensitive

### Order Not Found (404)
- Make sure order_id is exactly as returned from create order endpoint
- Format should be: order_XXXXXXXXXXXXXXXX (order_ + 16 alphanumeric)

### Payment Not Transitioning to Success/Failed
- Payment processing happens asynchronously
- Wait at least 5 seconds (or 1 second in test mode)
- Poll the GET /api/v1/payments/{payment_id} endpoint repeatedly

### Database Connection Failed
- Ensure PostgreSQL container is running: `docker-compose ps`
- Check logs: `docker-compose logs postgres`
- Verify health check passes

### Frontend Not Loading
- Check if nginx containers are running
- Verify ports 3000 and 3001 are accessible
- Check browser console for errors

## Expected Status Codes

- **200/201**: Successful request
- **400**: Validation error (BAD_REQUEST_ERROR)
- **401**: Authentication error (AUTHENTICATION_ERROR)
- **404**: Resource not found (NOT_FOUND_ERROR)
- **500**: Server error (INTERNAL_ERROR)

## Card Test Numbers

Use these for testing:

| Network | Card Number | Expected Result |
|---------|------------|-----------------|
| Visa | 4111111111111111 | Valid |
| Visa | 4111111111111112 | Invalid (fails Luhn) |
| Mastercard | 5500000000000004 | Valid |
| Amex | 378282246310005 | Valid |
| RuPay | 6011111111111117 | Valid |

## Stopping the Application

```bash
docker-compose down
```

This stops all containers but preserves data in PostgreSQL volume.

To completely remove all data:

```bash
docker-compose down -v
```

This removes containers and volumes, resetting the database.
