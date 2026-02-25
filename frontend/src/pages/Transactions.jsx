import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Transactions.css';

function Transactions() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [apiKey] = useState(localStorage.getItem('apiKey'));
  const [apiSecret] = useState(localStorage.getItem('apiSecret'));

  useEffect(() => {
    if (!apiKey || !apiSecret) {
      navigate('/login');
      return;
    }
    fetchTransactions();
  }, [apiKey, apiSecret, navigate]);

  const fetchTransactions = async () => {
    try {
      const response = await fetch('/api/v1/dashboard/payments', {
        headers: {
          'X-Api-Key': apiKey,
          'X-Api-Secret': apiSecret
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data);
      } else if (response.status === 401) {
        localStorage.clear();
        navigate('/login');
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatAmount = (amount) => {
    return `₹${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getStatusClass = (status) => {
    return `status-${status}`;
  };

  return (
    <div className="transactions-container">
      <nav className="navbar">
        <div className="navbar-brand">Payment Gateway Dashboard</div>
        <div className="navbar-menu">
          <a href="/dashboard">Dashboard</a>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </nav>

      <div className="transactions-content">
        <h1>Transactions</h1>
        <table data-testid="transactions-table" className="transactions-table">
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
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="6" className="no-data">No transactions found</td>
              </tr>
            ) : (
              transactions.map((transaction) => (
                <tr key={transaction.id} data-testid="transaction-row" data-payment-id={transaction.id}>
                  <td data-testid="payment-id">{transaction.id}</td>
                  <td data-testid="order-id">{transaction.order_id}</td>
                  <td data-testid="amount">{formatAmount(transaction.amount)}</td>
                  <td data-testid="method">{transaction.method.toUpperCase()}</td>
                  <td data-testid="status" className={getStatusClass(transaction.status)}>
                    {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                  </td>
                  <td data-testid="created-at">{formatDate(transaction.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <button onClick={fetchTransactions} className="refresh-btn">Refresh</button>
      </div>
    </div>
  );
}

export default Transactions;
