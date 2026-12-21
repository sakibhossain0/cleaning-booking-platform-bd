import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatDate, formatTaka, translate } from '../format.js';

export default function MyBookings({ t, lang }) {
  const [bookings, setBookings] = useState([]);
  const [reviewedIds, setReviewedIds] = useState([]); // bookings the customer has already reviewed
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [params] = useSearchParams();

  function loadBookings() {
    api('/bookings/my')
      .then((data) => {
        setBookings(data.bookings);
        setReviewedIds(data.reviewedIds);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    const booked = params.get('booked'); // the new booking's reference, like BK-7KQ2-9MX4
    const sessionId = params.get('session_id'); // Stripe adds this when it sends the customer back
    if (booked) {
      setMessage(`${t.booked}: ${booked}`);
    }
    if (sessionId) {
      // Ask our server to check with Stripe that the card payment went through
      api('/payments/confirm', 'POST', { sessionId })
        .then(() => setMessage(t.paid))
        .catch((err) => setError(err.message))
        .finally(loadBookings);
    } else {
      loadBookings();
    }
  }, []);

  async function cancel(id) {
    if (!window.confirm(t.cancelQuestion)) return;
    try {
      await api(`/bookings/${id}/cancel`, 'PUT');
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

  // Card bookings that are not paid yet: open Stripe's payment page again
  async function payNow(id) {
    try {
      const data = await api('/payments/checkout/' + id, 'POST');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendReview(e, bookingId) {
    e.preventDefault();
    setError('');
    try {
      await api('/reviews', 'POST', {
        bookingId,
        rating: e.target.rating.value,
        comment: e.target.comment.value,
        language: lang,
      });
      setMessage(t.reviewThanks);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>{t.myBookings}</h1>
        <Link to="/book" className="btn">{t.quickTitle}</Link>
      </div>

      {message && <p className="alert alert-success">{message}</p>}
      {error && <p className="alert alert-error">{error}</p>}
      {bookings.length === 0 && <p className="muted">{t.noBookings}</p>}

      {bookings.map((b) => {
        const canPay = b.paymentMethod === 'card' && b.paymentStatus !== 'paid' && b.status !== 'cancelled';
        const canCancel = b.status === 'pending' || b.status === 'confirmed';
        const canReview = b.status === 'completed' && !reviewedIds.includes(b._id);
        return (
          <div key={b._id} className="card">
            <div className="card-top">
              <div>
                {/* service and serviceArea come with their names in both languages (populate on the server) */}
                <h3>{b.service ? translate(b.service.name, lang) : b.serviceName}</h3>
                <p className="muted small">
                  {formatDate(b.startAt, lang)} · {b.serviceArea ? translate(b.serviceArea.name, lang) : b.address.areaName} · {b.reference}
                </p>
              </div>
              <span className={'badge badge-' + b.status}>{t.status[b.status]}</span>
            </div>

            <p>
              {t.cleaners}: {b.cleanersCount} · {t.hours}: {b.durationHours} · <b>{formatTaka(b.price.total, lang)}</b> ·{' '}
              {t.methods[b.paymentMethod]}, {t.paymentStatus[b.paymentStatus]}
            </p>

            {(canPay || canCancel) && (
              <div className="actions">
                {canPay && <button className="btn btn-small" onClick={() => payNow(b._id)}>{t.payNow}</button>}
                {canCancel && <button className="btn btn-danger btn-small" onClick={() => cancel(b._id)}>{t.cancel}</button>}
              </div>
            )}

            {/* After a completed cleaning the customer can leave one review */}
            {canReview && (
              <form className="review-form" onSubmit={(e) => sendReview(e, b._id)}>
                <h3>{t.rateTitle}</h3>
                <select name="rating" defaultValue="5" className="rating" aria-label={t.rateTitle}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{'★'.repeat(n)}</option>
                  ))}
                </select>
                <textarea name="comment" rows="2" placeholder={t.comment} />
                <button className="btn btn-small">{t.sendReview}</button>
              </form>
            )}
          </div>
        );
      })}
    </>
  );
}
