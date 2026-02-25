import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email === 'test@example.com') {
      localStorage.setItem('userEmail', email);
      localStorage.setItem('apiKey', 'key_test_abc123');
      localStorage.setItem('apiSecret', 'secret_test_xyz789');
      navigate('/dashboard');
    } else {
      alert('Invalid credentials. Use: test@example.com');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Payment Gateway</h1>
        <form data-testid="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              data-testid="email-input"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <input
              data-testid="password-input"
              type="password"
              placeholder="Password"
              required
            />
          </div>
          <button data-testid="login-button" type="submit">
            Login
          </button>
        </form>
        <p className="hint">Demo: Use test@example.com with any password</p>
      </div>
    </div>
  );
}

export default Login;
