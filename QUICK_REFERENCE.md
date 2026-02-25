# Quick Reference Guide

## 🚀 Start Payment Gateway

```bash
cd /path/to/payment-gateway
docker-compose up -d
```

Wait ~30 seconds for services to be ready.

---

## 🔗 Access Services

| Service | URL | Purpose |
|---------|-----|---------|
| API | http://localhost:8000 | Backend API |
| Health | http://localhost:8000/health | Health check |
| Dashboard | http://localhost:3000/login | Merchant dashboard |
| Checkout | http://localhost:3001/checkout?order_id=XXX | Payment page |

---

## 🔑 Test Credentials

**API Authentication:**
```
X-Api-Key: key_test_abc123
X-Api-Secret: secret_test_xyz789
```

**Dashboard Login:**
```
Email: test@example.com
Password: (any value)
```

**Test Payment Methods:**
```
UPI: user@paytm, john@okhdfcbank, test@phonepe
Card: 4111111111111111 (Visa), 5500000000000004 (Mastercard)
Expiry: Any future date (e.g., 12/25)
CVV: Any 3 digits (e.g., 123)
```

---

## 📝 Common API Calls

### Health Check
```bash
curl http://localhost:8000/health
```
✅ Should return: `{"status": "healthy", "database": "connected", ...}`

### Get Test Merchant
```bash
curl http://localhost:8000/api/v1/test/merchant
```

### Create Order
```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000, "currency": "INR"}'
```
📌 Save the `order_id` from response

### Create UPI Payment
```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"order_id": "{order_id}", "method": "upi", "vpa": "user@paytm"}'
```
📌 Save the `payment_id` from response

### Check Payment Status
```bash
curl http://localhost:8000/api/v1/payments/{payment_id} \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789"
```
⏳ Wait 5-10 seconds before checking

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

---

## 📊 Test Workflow

### 1. Verify API is Running
```bash
curl http://localhost:8000/health
```

### 2. Create an Order
```bash
ORDER_ID=$(curl -s -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}' | grep -o '"id":"[^"]*"' | cut -d'"' -f4)

echo "Order ID: $ORDER_ID"
```

### 3. Visit Checkout Page
Open in browser: `http://localhost:3001/checkout?order_id=$ORDER_ID`

### 4. Complete Payment
- Click UPI or Card
- Fill form with test data
- Click Pay button
- Wait for success/error

### 5. View in Dashboard
- Login at: http://localhost:3000/login
- Email: test@example.com
- See transaction in "Transactions" page

---

## 🔧 Docker Management

### View Running Services
```bash
docker-compose ps
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f postgres
docker-compose logs -f dashboard
docker-compose logs -f checkout
```

### Stop Services (keep data)
```bash
docker-compose down
```

### Stop and Delete Everything
```bash
docker-compose down -v
```

### Restart Services
```bash
docker-compose down && docker-compose up -d
```

---

## ⚙️ Test Mode

### Enable Deterministic Testing
Edit `.env`:
```env
TEST_MODE=true
TEST_PAYMENT_SUCCESS=true
TEST_PROCESSING_DELAY=1000
```

Restart:
```bash
docker-compose down && docker-compose up -d
```

Now:
- ✅ All payments succeed
- ⏱️ Processing takes exactly 1 second
- 🎯 Repeat payments behave identically

### Test Failure Mode
```env
TEST_MODE=true
TEST_PAYMENT_SUCCESS=false
TEST_PROCESSING_DELAY=1000
```

Now:
- ❌ All payments fail
- 📝 Error codes and descriptions populate
- 🔄 Retry button appears

---

## 🐛 Troubleshooting

### API Not Running
```bash
# Check status
docker-compose ps

# View logs
docker-compose logs api

# Restart
docker-compose restart api
```

### Database Connection Failed
```bash
# Check PostgreSQL
docker-compose logs postgres

# Verify database is healthy
docker exec pg_gateway pg_isready -U gateway_user -d payment_gateway
```

### Port Already in Use
```bash
# Find process using port
lsof -i :8000

# Kill process
kill -9 <PID>

# Or change port in docker-compose.yml
```

### Frontend Not Loading
```bash
# Check dashboard logs
docker-compose logs dashboard

# Clear browser cache and hard refresh
# Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
```

---

## 📝 File Descriptions

```
README.md
  → Project overview and getting started

TESTING.md
  → Detailed testing guide with all curl examples

DEPLOYMENT_CHECKLIST.md
  → Pre-deployment verification checklist

DATA_TESTID_REFERENCE.md
  → All HTML data-testid attributes for testing

ARCHITECTURE.md
  → Complete system architecture and design

IMPLEMENTATION_SUMMARY.md
  → What's included and key features

.env
  → Current environment configuration

.env.example
  → Template for environment variables

docker-compose.yml
  → Service definitions and networking

backend/
  → Node.js/Express API server
  ├── src/index.js (entry point)
  ├── src/routes/ (API endpoints)
  ├── src/services/ (business logic)
  ├── src/config/ (database setup)
  └── src/middleware/ (authentication)

frontend/
  → React dashboard (port 3000)
  ├── src/pages/Login.jsx
  ├── src/pages/Dashboard.jsx
  └── src/pages/Transactions.jsx

checkout-page/
  → React checkout (port 3001)
  └── src/pages/Checkout.jsx
```

---

## ✅ Verification Checklist

Before submission, run these checks:

```bash
# 1. All services running?
docker-compose ps
# ✅ All 4 containers should say "Up"

# 2. API is healthy?
curl http://localhost:8000/health
# ✅ Should return status: "healthy", database: "connected"

# 3. Test merchant seeded?
curl http://localhost:8000/api/v1/test/merchant
# ✅ Should return email: "test@example.com", seeded: true

# 4. Can create order?
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"amount": 50000}'
# ✅ Should return 201 with order_id

# 5. Can create payment?
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{"order_id": "order_XXX", "method": "upi", "vpa": "user@paytm"}'
# ✅ Should return 201 with payment_id and status: "processing"

# 6. Dashboard accessible?
# ✅ http://localhost:3000/login should load

# 7. Checkout accessible?
# ✅ http://localhost:3001/checkout?order_id=order_XXX should load

# 8. No error logs?
docker-compose logs | grep -i error
# ✅ Should show no ERRORs
```

---

## 🎯 Success Criteria

Your submission is ready when:

- [x] `docker-compose up -d` starts all services
- [x] `/health` endpoint returns healthy status
- [x] Test merchant is seeded automatically
- [x] Dashboard login works with test@example.com
- [x] API endpoints respond with correct status codes
- [x] Payment validation works (VPA, Luhn, expiry)
- [x] Payments process with 5-10 second delay
- [x] Success/failure randomly determined (90% UPI, 95% card)
- [x] Checkout page displays and processes payments
- [x] All data-testid attributes are present
- [x] Test mode enables deterministic testing
- [x] No full card numbers stored in database
- [x] Error codes match specification exactly

---

## 📞 Quick Links

**Essential Commands:**
```bash
# Start
docker-compose up -d

# Verify
curl http://localhost:8000/health

# Logs
docker-compose logs -f api

# Stop
docker-compose down
```

**URL Shortcuts:**
- Dashboard: http://localhost:3000/login
- API Status: http://localhost:8000/health
- Test Endpoint: http://localhost:8000/api/v1/test/merchant

**Test Data:**
- Email: test@example.com
- API Key: key_test_abc123
- API Secret: secret_test_xyz789

---

## 🎓 Learning Path

1. **Start Services**: `docker-compose up -d`
2. **Read README.md**: High-level overview
3. **Check Health**: `curl http://localhost:8000/health`
4. **Create Order**: API call to `/api/v1/orders`
5. **Checkout Page**: http://localhost:3001/checkout?order_id=XXX
6. **Dashboard Login**: http://localhost:3000/login
7. **View Transactions**: Check payment history
8. **Review Code**: Explore backend/frontend directories
9. **Read ARCHITECTURE.md**: Understand design patterns
10. **Run Tests**: Follow TESTING.md guide

---

## 💡 Pro Tips

1. **Use Test Mode** for consistent results during evaluation
   ```env
   TEST_MODE=true
   TEST_PAYMENT_SUCCESS=true
   TEST_PROCESSING_DELAY=1000
   ```

2. **Keep Logs Running** while testing
   ```bash
   docker-compose logs -f api
   ```

3. **Test Invalid Inputs** to verify error handling
   ```bash
   # Invalid VPA
   curl -X POST http://localhost:8000/api/v1/payments \
     ... -d '{"order_id": "...", "method": "upi", "vpa": "invalid vpa"}'
   ```

4. **Check Database** directly
   ```bash
   docker exec pg_gateway psql -U gateway_user -d payment_gateway \
     -c "SELECT * FROM merchants LIMIT 1;"
   ```

5. **Monitor Card Security**
   ```bash
   docker exec pg_gateway psql -U gateway_user -d payment_gateway \
     -c "SELECT card_last4 FROM payments LIMIT 1;"
   # Should only show last 4 digits
   ```

---

**Everything is ready!** 🎉

Start with: `docker-compose up -d`

Then verify with: `curl http://localhost:8000/health`

Enjoy your payment gateway! 🚀
