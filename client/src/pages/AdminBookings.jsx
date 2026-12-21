import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, formatTaka } from '../format.js';
import text from '../text.js';

// The admin pages are in English: text.en.status is { pending: 'Waiting for confirmation', ... }
const { status: STATUS_NAMES, methods, paymentStatus, genders } = text.en;
const STATUSES = Object.keys(STATUS_NAMES); // ['pending', 'confirmed', ...]

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [cleaners, setCleaners] = useState([]);
  const [status, setStatus] = useState(''); // '' means all bookings
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  function loadBookings() {
    api('/bookings?status=' + status)
      .then((data) => setBookings(data))
      .catch((err) => setError(err.message));
  }

  // Load the bookings when the page opens, and again every time the filter changes
  useEffect(() => {
    loadBookings();
  }, [status]);

  // The cleaners are loaded once, for the "assign cleaners" boxes
  useEffect(() => {
    api('/cleaners')
      .then((data) => setCleaners(data))
      .catch((err) => setError(err.message));
  }, []);

  // changes is { status: 'confirmed' }, { cleaners: [ids] } or { paid: true }
  async function updateBooking(id, changes) {
    setError('');
    setSuccess('');
    try {
      await api('/bookings/' + id, 'PUT', changes);
      setSuccess('Saved');
      loadBookings();
    } catch (err) {
      setError(err.message); // e.g. "This cleaner has another job at that time"
    }
  }

  // FormData collects the ticked cleaner boxes of this booking's form
  function saveCleaners(e, id) {
    e.preventDefault();
    updateBooking(id, { cleaners: new FormData(e.target).getAll('cleaners') });
  }

  return (
    <>
      <h1>Bookings</h1>
      <p className="muted">The soonest booking comes first.</p>

      <div className="chips">
        {['', ...STATUSES].map((s) => (
          <button key={s} className={status === s ? 'chip chip-active' : 'chip'} onClick={() => setStatus(s)}>
            {s ? STATUS_NAMES[s] : 'All'}
          </button>
        ))}
      </div>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}
      {bookings.length === 0 && <p className="muted">No bookings here.</p>}

      {bookings.map((b) => {
        // Only active cleaners, and only women or men if the customer asked for that
        const suitable = cleaners.filter(
          (c) => c.status === 'active' && (b.cleanerGender === 'any' || c.gender === b.cleanerGender),
        );
        return (
          <div key={b._id} className="card">
            <div className="card-top">
              <div>
                <h3>{b.serviceName}</h3>
                <p className="muted small">{formatDate(b.startAt)} · {b.reference}</p>
              </div>
              <span className={'badge badge-' + b.status}>{STATUS_NAMES[b.status]}</span>
            </div>

            <p>
              <b>{b.contact.name}</b> · {b.contact.phone}
              <br />
              {/* filter(Boolean) drops the empty parts, join puts commas between the rest */}
              {[b.address.flat, b.address.house, b.address.road, b.address.areaName].filter(Boolean).join(', ')}
              {b.address.landmark && ` (near ${b.address.landmark})`}
              <br />
              {b.cleanersCount} cleaner(s) · {b.durationHours} hours · <b>{formatTaka(b.price.total)}</b> ·{' '}
              {methods[b.paymentMethod]}, {paymentStatus[b.paymentStatus]}
              {b.cleanerGender !== 'any' && ` · ${genders[b.cleanerGender]}`}
            </p>
            {b.specialRequests && <p className="muted">"{b.specialRequests}"</p>}

            <div className="booking-admin">
              <label>
                Status
                <select value={b.status} onChange={(e) => updateBooking(b._id, { status: e.target.value })}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{STATUS_NAMES[s]}</option>
                  ))}
                </select>
              </label>

              <form onSubmit={(e) => saveCleaners(e, b._id)}>
                <p className="field-title">Cleaners (needs {b.cleanersCount})</p>
                <div className="form-grid">
                  {suitable.map((c) => (
                    <label key={c._id} className="checkbox">
                      <input type="checkbox" name="cleaners" value={c._id} defaultChecked={b.assignedCleaners.includes(c._id)} />
                      {c.name}
                    </label>
                  ))}
                </div>
                <button className="btn btn-small">Save cleaners</button>
              </form>

              {/* bKash, Nagad and cash are paid after the job. Card payments are marked paid by Stripe. */}
              {b.paymentStatus !== 'paid' && b.paymentMethod !== 'card' && (
                <button className="btn btn-light btn-small" onClick={() => updateBooking(b._id, { paid: true })}>
                  Mark paid
                </button>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
