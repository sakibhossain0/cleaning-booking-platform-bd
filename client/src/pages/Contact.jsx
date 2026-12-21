import { useState } from 'react';
import { api } from '../api.js';

export default function Contact({ t, user, settings }) {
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
      await api('/contact', 'POST', form);
      setSuccess(t.contactThanks);
      setForm(emptyForm); // empty the form again
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="contact-layout">
      <form className="card" onSubmit={handleSubmit}>
        <h1>{t.contactTitle}</h1>
        <p className="muted">{t.contactLead}</p>

        {success && <p className="alert alert-success">{success}</p>}
        {error && <p className="alert alert-error">{error}</p>}

        <label>
          {t.yourName}
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <div className="row-2">
          <label>
            {t.mobile}
            <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" />
          </label>
          <label>
            {t.email}
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>
        </div>
        <label>
          {t.replyHow}
          <select name="preferredContact" value={form.preferredContact} onChange={handleChange}>
            <option value="phone">{t.replyOptions.phone}</option>
            <option value="whatsapp">{t.replyOptions.whatsapp}</option>
            <option value="messenger">{t.replyOptions.messenger}</option>
            <option value="email">{t.replyOptions.email}</option>
          </select>
        </label>
        <label>
          {t.message}
          <textarea name="message" rows="5" value={form.message} onChange={handleChange} required />
        </label>
        <label className="checkbox">
          <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} required />
          {t.consent}
        </label>
        <button className="btn">{t.send}</button>
      </form>

      <aside className="card">
        <h3>{t.office}</h3>
        <p><b>{t.openingHours}</b><br />{t.everyDay}</p>
        {/* These details come from the admin Settings page */}
        {settings.address && <p><b>{t.address}</b><br />{settings.address}</p>}
        {settings.hotline && <p><b>{t.hotline}</b><br />{settings.hotline}</p>}
        {settings.email && <p><b>{t.email}</b><br />{settings.email}</p>}
        <p><b>{t.replyTime}</b><br />{t.replyTimeText}</p>
        {settings.messengerUrl && (
          <a className="btn btn-light btn-full" href={settings.messengerUrl} target="_blank" rel="noreferrer">
            {t.chatMessenger}
          </a>
        )}
        {/* Google Maps shows the address. encodeURIComponent makes it safe to put in a web address. */}
        {settings.address && (
          <iframe
            className="map"
            title={t.address}
            src={'https://maps.google.com/maps?q=' + encodeURIComponent(settings.address) + '&output=embed'}
            loading="lazy"
          />
        )}
      </aside>
    </div>
  );
}
