import { useEffect, useState } from 'react';
import { api } from '../api.js';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'closed', label: 'Closed' },
  { value: 'spam', label: 'Spam' },
];

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(''); // '' means all messages
  const [error, setError] = useState('');

  function loadMessages() {
    api('/contact?status=' + status)
      .then((data) => setMessages(data))
      .catch((err) => setError(err.message));
  }

  // Load the messages when the page opens, and again every time the filter changes
  useEffect(() => {
    loadMessages();
  }, [status]);

  async function changeStatus(id, newStatus) {
    try {
      await api('/contact/' + id, 'PUT', { status: newStatus });
      loadMessages();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteMessage(id) {
    if (!window.confirm('Delete this message?')) return;
    try {
      await api('/contact/' + id, 'DELETE');
      loadMessages();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Messages</h1>
      <p className="muted">Messages sent from the Contact page, newest first.</p>

      <div className="chips">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            className={status === s.value ? 'chip chip-active' : 'chip'}
            onClick={() => setStatus(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {messages.length === 0 && <p className="muted">No messages here.</p>}

      {messages.map((m) => (
        <div key={m._id} className="card message">
          <div className="message-top">
            <div>
              <b>{m.name}</b>
              <div className="muted small">
                {m.phone && <span>{m.phone} · </span>}
                {m.email && <span>{m.email} · </span>}
                Reply by {m.preferredContact} · {new Date(m.createdAt).toLocaleString('en-GB')}
              </div>
            </div>
            <span className={'badge badge-' + m.status}>{m.status.replace('_', ' ')}</span>
          </div>

          <p className="message-text">{m.message}</p>

          <div className="message-actions">
            <select value={m.status} onChange={(e) => changeStatus(m._id, e.target.value)}>
              <option value="new">New</option>
              <option value="in_progress">In progress</option>
              <option value="closed">Closed</option>
              <option value="spam">Spam</option>
            </select>
            <button className="btn btn-danger btn-small" onClick={() => deleteMessage(m._id)}>
              Delete
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
