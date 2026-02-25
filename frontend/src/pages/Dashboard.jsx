import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total_transactions: 0,
    total_amount: 0,
    successful_transactions: 0,
    successful_amount: 0
  });
  const [apiKey] = useState(localStorage.getItem('apiKey'));
  const [apiSecret] = useState(localStorage.getItem('apiSecret'));

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/v1/test/merchant', {
        headers: {
          'X-Api-Key': apiKey,
          'X-Api-Secret': apiSecret
        }
      });

      if (response.ok) {
        // Fetch payments to calculate stats
        const paymentsResponse = await fetch('/api/v1/dashboard/stats', {
          headers: {
            'X-Api-Key': apiKey,
            'X-Api-Secret': apiSecret
          }
        });

        if (paymentsResponse.ok) {
          const statsData = await paymentsResponse.json();
          setStats(statsData);
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const calculateSuccessRate = () => {
    if (stats.total_transactions === 0) return '0%';
    const rate = (stats.successful_transactions / stats.total_transactions) * 100;
    return `${Math.round(rate)}%`;
  };

  const formatAmount = (amount) => {
    return `₹${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="dashboard-container">
      <nav className="navbar">
        <div className="navbar-brand">Payment Gateway Dashboard</div>
        <div className="navbar-menu">
          <a href="/dashboard/transactions">Transactions</a>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </nav>

      <div className="dashboard-content">
        <div data-testid="dashboard" className="dashboard">
          <div className="section-title">API Credentials</div>
          <div data-testid="api-credentials" className="api-credentials">
            <div className="credential-item">
              <label>API Key</label>
              <span data-testid="api-key">{apiKey}</span>
            </div>
            <div className="credential-item">
              <label>API Secret</label>
              <span data-testid="api-secret" className="secret">{apiSecret}</span>
            </div>
          </div>

          <div className="section-title">Transaction Statistics</div>
          <div data-testid="stats-container" className="stats-container">
            <div className="stat-card">
              <div className="stat-label">Total Transactions</div>
              <div data-testid="total-transactions" className="stat-value">
                {stats.total_transactions}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Amount</div>
              <div data-testid="total-amount" className="stat-value">
                {formatAmount(stats.total_amount)}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Success Rate</div>
              <div data-testid="success-rate" className="stat-value">
                {calculateSuccessRate()}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Successful Amount</div>
              <div className="stat-value">
                {formatAmount(stats.successful_amount)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
