import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Register({ onLogin }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // One function for every input: e.target.name tells us which field changed
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match');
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
      navigate('/account');
    } catch (err) {
      setError(err.message); // the server's message, e.g. "This mobile number is already registered"
    }
  }

  return (
    <div className="card auth-card">
      <h1>Create an account</h1>
      <p className="muted">Register with your mobile number. Email is optional.</p>

      {error && <p className="alert alert-error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          Full name
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <label>
          Mobile number
          <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" required />
        </label>
        <label>
          Email <span className="muted">(optional)</span>
          <input type="email" name="email" value={form.email} onChange={handleChange} />
        </label>
        <label>
          Password <span className="muted">(at least 6 characters)</span>
          <input type="password" name="password" value={form.password} onChange={handleChange} minLength={6} required />
        </label>
        <label>
          Confirm password
          <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required />
        </label>
        <button className="btn btn-full">Create account</button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
