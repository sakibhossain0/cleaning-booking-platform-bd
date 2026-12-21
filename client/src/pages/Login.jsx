import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Login({ t, onLogin }) {
  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api('/auth/login', 'POST', form);
      onLogin(data); // save the token and the user (see App.jsx)
      // Go back to the page that sent us here (like /book), or else:
      // admins to the dashboard, customers to their bookings
      const home = data.user.role === 'admin' ? '/admin' : '/my-bookings';
      navigate(location.state?.from || home);
    } catch (err) {
      setError(err.message); // e.g. "Wrong mobile number or password"
    }
  }

  return (
    <div className="card auth-card">
      <h1>{t.login}</h1>
      <p className="muted">{t.loginLead}</p>

      {error && <p className="alert alert-error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          {t.mobile}
          <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" required />
        </label>
        <label>
          {t.password}
          <input type="password" name="password" value={form.password} onChange={handleChange} required />
        </label>
        <button className="btn btn-full">{t.login}</button>
      </form>

      <p className="auth-switch">
        {/* state: Register also sends the customer back to the page they came from */}
        {t.newHere} <Link to="/register" state={location.state}>{t.createAccount}</Link>
      </p>
    </div>
  );
}
