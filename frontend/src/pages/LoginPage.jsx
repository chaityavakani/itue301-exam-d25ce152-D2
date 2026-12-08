import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function LoginPage() {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) {
    return (
      <section className="page-container">
        <div className="card auth-card">
          <h1>Already Signed In</h1>
          <p className="muted">
            You are logged in as <strong>{role}</strong>.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(
              role === 'admin'
                ? '/admin'
                : role === 'agent'
                  ? '/agent'
                  : '/my-parcels',
            )}
          >
            Go to Dashboard
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const path = mode === 'register' ? 'auth/register' : 'auth/login';
      const body = { email: email.trim(), password };
      if (mode === 'register') {
        body.name = name.trim();
        body.phone = phone.trim();
      }

      const response = await apiFetch(path, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const { customer, token } = response.data;
      login({ customer, token, role: customer.role });
      navigate(
        customer.role === 'admin'
          ? '/admin'
          : customer.role === 'agent'
            ? '/agent'
            : '/my-parcels',
      );
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        <h1>{mode === 'login' ? 'Welcome Back' : 'Create Customer Account'}</h1>
        <p className="muted">
          {mode === 'login'
            ? 'Sign in to book and track your SwiftParcel shipments.'
            : 'Register as a customer to start shipping parcels.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Patel"
                  required
                />
              </label>

              <label className="field">
                <span>Phone</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </label>
            </>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@swiftparcel.in"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </section>
  );
}

