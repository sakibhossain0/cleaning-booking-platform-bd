import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Register({ t, onLogin }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // One function for every input: e.target.name tells us which field changed
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setError('');

    if (form.password !== form.confirmPassword) {
      setError(t.passwordsDiffer);
      return;
    }

    try {
      const data = await api('/auth/register', 'POST', {
        name: form.name,
        phone: form.phone,
        email: form.email,
        password: form.password,
      });
      onLogin(data); // save the token and the user (see App.jsx)
      navigate(location.state?.from || '/book'); // back to the page that sent us here, or start a booking
    } catch (err) {
      setError(err.message); // the server's message, e.g. "This mobile number is already registered"
    }
  }

  return (
    <div className="card auth-card">
      <h1>{t.createAccount}</h1>
      <p className="muted">{t.registerLead}</p>

      {error && <p className="alert alert-error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          {t.fullName}
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <label>
          {t.mobile}
          <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" required />
        </label>
        <label>
          {t.email} <span className="muted">{t.optional}</span>
          <input type="email" name="email" value={form.email} onChange={handleChange} />
        </label>
        <label>
          {t.password} <span className="muted">{t.passwordHint}</span>
          <input type="password" name="password" value={form.password} onChange={handleChange} minLength={6} required />
        </label>
        <label>
          {t.confirmPassword}
          <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required />
        </label>
        <button className="btn btn-full">{t.createAccount}</button>
      </form>

      <p className="auth-switch">
        {t.haveAccount} <Link to="/login" state={location.state}>{t.login}</Link>
      </p>
    </div>
  );
}
