import React, { useState, useEffect } from 'react';
import './Checkout.css';

function Checkout() {
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [vpa, setVpa] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardholderName, setCardholderName] = useState('');

  useEffect(() => {
    // Get order_id from URL parameters
    const params = new URLSearchParams(window.location.search);
    const oid = params.get('order_id');
    
    if (oid) {
      setOrderId(oid);
      fetchOrder(oid);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchOrder = async (oid) => {
    try {
      const response = await fetch(`/api/v1/orders/${oid}/public`);
      if (response.ok) {
        const orderData = await response.json();
        setOrder(orderData);
      } else {
        setOrder(null);
      }
    } catch (error) {
      console.error('Error fetching order:', error);
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentMethodSelect = (method) => {
    setPaymentMethod(method);
  };

  const handleUPISubmit = async (e) => {
    e.preventDefault();
    if (!vpa) {
      alert('Please enter VPA');
      return;
    }
    
    await processPayment('upi', { vpa });
  };

  const handleCardSubmit = async (e) => {
    e.preventDefault();
    if (!cardNumber || !expiry || !cvv || !cardholderName) {
      alert('Please fill all card details');
      return;
    }

    const [month, year] = expiry.split('/');
    await processPayment('card', {
      number: cardNumber,
      expiry_month: month,
      expiry_year: year,
      cvv,
      holder_name: cardholderName
    });
  };

  const processPayment = async (method, paymentDetails) => {
    setProcessingPayment(true);

    try {
      const paymentPayload = {
        order_id: orderId,
        method
      };

      if (method === 'upi') {
        paymentPayload.vpa = paymentDetails.vpa;
      } else if (method === 'card') {
        paymentPayload.card = paymentDetails;
      }

      const response = await fetch('/api/v1/payments/public', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(paymentPayload)
      });

      if (response.ok) {
        const paymentData = await response.json();
        pollPaymentStatus(paymentData.id);
      } else {
        const error = await response.json();
        setPaymentResult({
          status: 'failed',
          error: error.error.description || 'Payment failed'
        });
        setProcessingPayment(false);
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      setPaymentResult({
        status: 'failed',
        error: 'Payment processing failed'
      });
      setProcessingPayment(false);
    }
  };

  const pollPaymentStatus = async (paymentId) => {
    const maxAttempts = 30;
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`/api/v1/payments/${paymentId}/public`);
        if (response.ok) {
          const paymentData = await response.json();

          if (paymentData.status === 'success' || paymentData.status === 'failed') {
            setPaymentResult({
              status: paymentData.status,
              paymentId: paymentData.id,
              error: paymentData.error_description
            });
            setProcessingPayment(false);
          } else if (attempts < maxAttempts) {
            attempts++;
            setTimeout(poll, 2000);
          } else {
            setPaymentResult({
              status: 'failed',
              error: 'Payment processing timeout'
            });
            setProcessingPayment(false);
          }
        }
      } catch (error) {
        console.error('Error polling payment status:', error);
        if (attempts < maxAttempts) {
          attempts++;
          setTimeout(poll, 2000);
        }
      }
    };

    poll();
  };

  const handleRetry = () => {
    setPaymentResult(null);
    setVpa('');
    setCardNumber('');
    setExpiry('');
    setCvv('');
    setCardholderName('');
    setPaymentMethod(null);
  };

  const formatAmount = (amount) => {
    return `₹${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (loading) {
    return <div className="checkout-loading">Loading...</div>;
  }

  if (!order) {
    return <div className="checkout-error">Order not found</div>;
  }

  return (
    <div data-testid="checkout-container" className="checkout-container">
      <div className="checkout-header">
        <h1>Payment Gateway Checkout</h1>
      </div>

      <div className="checkout-body">
        <div data-testid="order-summary" className="order-summary">
          <h2>Complete Payment</h2>
          <div className="order-info">
            <div className="info-row">
              <span>Amount:</span>
              <span data-testid="order-amount">{formatAmount(order.amount)}</span>
            </div>
            <div className="info-row">
              <span>Order ID:</span>
              <span data-testid="order-id">{order.id}</span>
            </div>
            <div className="info-row">
              <span>Currency:</span>
              <span>{order.currency}</span>
            </div>
            <div className="info-row">
              <span>Status:</span>
              <span>{order.status}</span>
            </div>
          </div>
        </div>

        {!paymentResult && (
          <>
            {!paymentMethod ? (
              <div data-testid="payment-methods" className="payment-methods">
                <h3>Select Payment Method</h3>
                <div className="method-buttons">
                  <button
                    data-testid="method-upi"
                    data-method="upi"
                    onClick={() => handlePaymentMethodSelect('upi')}
                    className="method-button"
                  >
                    <div className="method-icon">📱</div>
                    <div>UPI</div>
                  </button>
                  <button
                    data-testid="method-card"
                    data-method="card"
                    onClick={() => handlePaymentMethodSelect('card')}
                    className="method-button"
                  >
                    <div className="method-icon">💳</div>
                    <div>Card</div>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {paymentMethod === 'upi' && (
                  <form data-testid="upi-form" onSubmit={handleUPISubmit} className="payment-form">
                    <h3>UPI Payment</h3>
                    <div className="form-group">
                      <input
                        data-testid="vpa-input"
                        type="text"
                        placeholder="username@bank"
                        value={vpa}
                        onChange={(e) => setVpa(e.target.value)}
                        required
                      />
                    </div>
                    <button data-testid="pay-button" type="submit" disabled={processingPayment}>
                      Pay {formatAmount(order.amount)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(null)}
                      className="back-button"
                    >
                      Back
                    </button>
                  </form>
                )}

                {paymentMethod === 'card' && (
                  <form data-testid="card-form" onSubmit={handleCardSubmit} className="payment-form">
                    <h3>Card Payment</h3>
                    <div className="form-group">
                      <input
                        data-testid="card-number-input"
                        type="text"
                        placeholder="Card Number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value.replace(/\s/g, ''))}
                        maxLength="19"
                        required
                      />
                    </div>
                    <div className="form-row">
                      <input
                        data-testid="expiry-input"
                        type="text"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        maxLength="5"
                        required
                      />
                      <input
                        data-testid="cvv-input"
                        type="text"
                        placeholder="CVV"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        maxLength="4"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <input
                        data-testid="cardholder-name-input"
                        type="text"
                        placeholder="Name on Card"
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        required
                      />
                    </div>
                    <button data-testid="pay-button" type="submit" disabled={processingPayment}>
                      Pay {formatAmount(order.amount)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(null)}
                      className="back-button"
                    >
                      Back
                    </button>
                  </form>
                )}
              </>
            )}
          </>
        )}

        {processingPayment && (
          <div data-testid="processing-state" className="payment-state processing-state">
            <div className="spinner"></div>
            <span data-testid="processing-message">Processing payment...</span>
          </div>
        )}

        {paymentResult && paymentResult.status === 'success' && (
          <div data-testid="success-state" className="payment-state success-state">
            <h2>Payment Successful!</h2>
            <div className="success-icon">✓</div>
            <div className="result-info">
              <div>
                <span>Payment ID:</span>
                <span data-testid="payment-id">{paymentResult.paymentId}</span>
              </div>
              <span data-testid="success-message">
                Your payment has been processed successfully
              </span>
            </div>
            <button onClick={handleRetry} className="action-button">
              Make Another Payment
            </button>
          </div>
        )}

        {paymentResult && paymentResult.status === 'failed' && (
          <div data-testid="error-state" className="payment-state error-state">
            <h2>Payment Failed</h2>
            <div className="error-icon">✗</div>
            <span data-testid="error-message">
              {paymentResult.error || 'Payment could not be processed'}
            </span>
            <button data-testid="retry-button" onClick={handleRetry} className="action-button">
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Checkout;
