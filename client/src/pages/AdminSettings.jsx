import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function AdminSettings({ onSave }) {
  const [form, setForm] = useState({ hotline: '', whatsapp: '', email: '', messengerUrl: '', address: '' });
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Put the saved details in the form. "|| ''" keeps every input filled with text, never undefined.
  function fillForm(data) {
    setForm({
      hotline: data.hotline || '',
      whatsapp: data.whatsapp || '',
      email: data.email || '',
      messengerUrl: data.messengerUrl || '',
      address: data.address || '',
    });
  }

  useEffect(() => {
    api('/settings')
      .then((data) => fillForm(data))
      .catch((err) => setError(err.message));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const data = await api('/settings', 'PUT', form);
      fillForm(data);
      onSave(data); // App.jsx updates the footer, the Contact page and the WhatsApp button at once
      setSuccess('Saved');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Settings</h1>
      <p className="muted">Business details shown in the footer, on the Contact page and on the WhatsApp button.</p>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>
            Hotline
            <input name="hotline" value={form.hotline} onChange={handleChange} />
          </label>
          <label>
            WhatsApp number
            <input type="tel" name="whatsapp" value={form.whatsapp} onChange={handleChange} placeholder="01712345678" />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>
          <label>
            Facebook Messenger link
            <input name="messengerUrl" value={form.messengerUrl} onChange={handleChange} placeholder="https://m.me/..." />
          </label>
        </div>
        <label>
          Office address
          <input name="address" value={form.address} onChange={handleChange} />
        </label>
        <button className="btn">Save settings</button>
      </form>
    </>
  );
}
