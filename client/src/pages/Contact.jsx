import { useState } from 'react';
import { api } from '../api.js';

export default function Contact({ user }) {
  // If the user is logged in, their name, mobile and email are filled in for them
  const emptyForm = {
    name: user ? user.name : '',
    phone: user ? user.phone : '',
    email: user && user.email ? user.email : '',
    preferredContact: 'phone',
    message: '',
    consent: false,
  };
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    // A checkbox gives "checked" (true or false); the other inputs give "value"
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const data = await api('/contact', 'POST', form);
      setSuccess(data.message);
      setForm(emptyForm); // empty the form again
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="contact-layout">
      <form className="card" onSubmit={handleSubmit}>
        <h1>Contact us</h1>
        <p className="muted">Ask a question or ask for a quote. Give us a mobile number or an email so we can reply.</p>

        {success && <p className="alert alert-success">{success}</p>}
        {error && <p className="alert alert-error">{error}</p>}

        <label>
          Your name
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <div className="row-2">
          <label>
            Mobile number
            <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>
        </div>
        <label>
          How should we reply?
          <select name="preferredContact" value={form.preferredContact} onChange={handleChange}>
            <option value="phone">Phone call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="messenger">Messenger</option>
            <option value="email">Email</option>
          </select>
        </label>
        <label>
          Message
          <textarea name="message" rows="5" value={form.message} onChange={handleChange} required />
        </label>
        <label className="checkbox">
          <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} required />
          I agree that you can use these details to reply to me.
        </label>
        <button className="btn">Send message</button>
      </form>

      <aside className="card">
        <h3>Our office</h3>
        <p><b>Opening hours</b><br />Every day, 8 AM to 8 PM</p>
        <p><b>Address</b><br />Gulshan 2, Dhaka 1212</p>
        <p><b>Reply time</b><br />We usually reply within a few hours.</p>
      </aside>
    </div>
  );
}
