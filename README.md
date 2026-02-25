# Payment Gateway

A comprehensive payment gateway system with merchant onboarding, payment order management, and multi-method payment processing (UPI and Cards).

## Features

- **Merchant Authentication**: API key and secret-based authentication for all protected endpoints
- **Order Management**: Create and retrieve payment orders with flexible metadata
- **Payment Processing**: Support for UPI and Card payments with simulation
- **Payment Validation**: 
  - VPA format validation for UPI
  - Luhn algorithm validation for card numbers
  - Card network detection (Visa, Mastercard, Amex, RuPay)
  - Expiry date validation
- **Dashboard**: Merchant dashboard with transaction statistics and payment history
- **Checkout Page**: Hosted checkout interface for customers to complete payments
- **Database**: PostgreSQL with proper schema and relationships
- **Docker**: Complete containerized deployment with docker-compose

## Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Git

### Installation

1. **Clone or extract the repository**
   ```bash
   cd payment-gateway
   ```

2. **Copy environment file**
   ```bash
   cp .env.example .env
   ```

3. **Start all services**
   ```bash
   docker-compose up -d
   ```

   This will start:
   - PostgreSQL database (port 5432)
   - API server (port 8000)
   - Dashboard (port 3000)
   - Checkout page (port 3001)

4. **Verify services are running**
   ```bash
   curl http://localhost:8000/health
   ```

   Expected response:
   ```json
   {
     "status": "healthy",
     "database": "connected",
     "timestamp": "2024-01-15T10:30:00Z"
   }
   ```

## Usage

### Test Merchant Credentials
The system automatically seeds a test merchant on startup:
- **Email**: test@example.com
- **API Key**: key_test_abc123
- **API Secret**: secret_test_xyz789

### Dashboard Access
1. Open http://localhost:3000/login
2. Log in with:
   - Email: test@example.com
   - Password: (any password)
3. View API credentials and transaction statistics
4. Navigate to Transactions page to see all payments

### Creating a Payment Order (via API)

```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "X-Api-Key: key_test_abc123" \
  -H "X-Api-Secret: secret_test_xyz789" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50000,
    "currency": "INR",
    "receipt": "receipt_123",
    "notes": {
      "customer_name": "John Doe"
    }
  }'
```

Response:
```json
{
  "id": "order_NXhj67fGH2jk9mPq",
  "merchant_id": "550e8400-e29b-41d4-a716-446655440000",
  "amount": 50000,
  "currency": "INR",
  "receipt": "receipt_123",
  "notes": {
    "customer_name": "John Doe"
  },
  "status": "created",
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Customer Payment Flow

1. Customer receives checkout link: `http://localhost:3001/checkout?order_id=order_NXhj67fGH2jk9mPq`
2. Customer selects payment method (UPI or Card)
3. For UPI: Enter VPA (e.g., user@paytm)
4. For Card: Enter card details
5. System processes payment with simulated delay (5-10 seconds in production, configurable in test mode)
6. Payment status updates to success or failed
7. Customer sees confirmation page

## API Endpoints

### Health Check
- **GET** `/health` - Check API health status

### Orders (Authenticated)
- **POST** `/api/v1/orders` - Create a new order
- **GET** `/api/v1/orders/{order_id}` - Get order details
- **GET** `/api/v1/orders/{order_id}/public` - Get order details (public, no auth)

### Payments (Authenticated)
- **POST** `/api/v1/payments` - Create a payment
- **GET** `/api/v1/payments/{payment_id}` - Get payment details
- **POST** `/api/v1/payments/public` - Create payment from checkout (public, no auth)
- **GET** `/api/v1/payments/{payment_id}/public` - Get payment details (public, no auth)

### Test Endpoints
- **GET** `/api/v1/test/merchant` - Get test merchant info

## Configuration

Environment variables (see `.env.example`):

```env
# Database
DATABASE_URL=postgresql://gateway_user:gateway_pass@postgres:5432/payment_gateway
PORT=8000

# Payment Success Rates (0.0 to 1.0)
UPI_SUCCESS_RATE=0.90
CARD_SUCCESS_RATE=0.95

# Processing Delay (milliseconds)
PROCESSING_DELAY_MIN=5000
PROCESSING_DELAY_MAX=10000

# Test Mode for Automated Evaluation
TEST_MODE=false
TEST_PAYMENT_SUCCESS=true
TEST_PROCESSING_DELAY=1000
```

## Test Mode

For automated evaluation with deterministic behavior:

```env
TEST_MODE=true
TEST_PAYMENT_SUCCESS=true  # or false for failure testing
TEST_PROCESSING_DELAY=1000  # Fixed delay in ms
```

## Payment Validation

### VPA Validation (UPI)
- Format: `username@bank`
- Example: `user@paytm`, `john.doe@okhdfcbank`
- Allowed characters: alphanumeric, dots, underscores, hyphens

### Card Validation
- **Luhn Algorithm**: Validates card number mathematically
- **Network Detection**: 
  - Visa: Starts with 4
  - Mastercard: Starts with 51-55
  - Amex: Starts with 34 or 37
  - RuPay: Starts with 60, 65, or 81-89
- **Expiry**: Must be in future or current month
- **Security**: Only last 4 digits stored, never stores CVV or full card number

## Database Schema

### Merchants Table
- id (UUID, PK)
- email (unique)
- api_key (unique)
- api_secret
- is_active
- created_at, updated_at

### Orders Table
- id (varchar, PK, format: order_XXXXXXXXXXXX)
- merchant_id (FK to merchants)
- amount (integer, minimum 100)
- currency (default: INR)
- status (default: created)
- created_at, updated_at

### Payments Table
- id (varchar, PK, format: pay_XXXXXXXXXXXX)
- order_id (FK to orders)
- merchant_id (FK to merchants)
- amount, currency
- method (upi or card)
- status (processing → success/failed)
- vpa (UPI)
- card_network, card_last4 (Card)
- error_code, error_description (if failed)
- created_at, updated_at

## Security Notes

- API authentication via X-Api-Key and X-Api-Secret headers
- Full card numbers and CVV never stored in database
- Payments processed with simulated delays (not real bank integration)
- Test merchant credentials hardcoded for development

## Troubleshooting

### Services won't start
```bash
# Check Docker logs
docker-compose logs -f api

# Ensure ports are available
lsof -i :8000
```

### Database connection failed
```bash
# Verify database is running
docker-compose ps

# Check database logs
docker-compose logs postgres
```

### API not accessible
```bash
# Check if API container is running
docker ps | grep gateway_api

# Test API health
curl -v http://localhost:8000/health
```

## Development

### Backend
- Node.js with Express.js
- PostgreSQL database
- Async payment processing with configurable delays

### Frontend
- React for dashboard
- React for checkout page
- Polling mechanism for payment status updates

### Deployment
- Docker containers for all services
- Docker Compose for orchestration
- Health checks for service readiness

##Complete Project Structure

```
payment-gateway/
├── docker-compose.yml
├── README.md
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── index.js
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   └── schema.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js
│   │   ├── services/
│   │   │   ├── validationService.js
│   │   │   ├── idGeneratorService.js
│   │   │   ├── orderService.js
│   │   │   └── paymentService.js
│   │   └── routes/
│   │       ├── healthRoutes.js
│   │       ├── orderRoutes.js
│   │       ├── paymentRoutes.js
│   │       └── testRoutes.js
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── nginx.conf
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.jsx
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       └── pages/
│           ├── Login.jsx
│           ├── Login.css
│           ├── Dashboard.jsx
│           ├── Dashboard.css
│           ├── Transactions.jsx
│           └── Transactions.css
└── checkout-page/
    ├── Dockerfile
    ├── package.json
    ├── nginx.conf
    ├── public/
    │   └── index.html
    └── src/
        ├── index.jsx
        ├── App.jsx
        ├── App.css
        ├── index.css
        └── pages/
            ├── Checkout.jsx
            └── Checkout.css
```

## License

This project is provided as-is for educational purposes.
