import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');

  function loadReviews() {
    api('/reviews/all')
      .then((data) => setReviews(data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadReviews();
  }, []);

  // Approved reviews are shown on the home page; rejected ones are not
  async function changeStatus(id, status) {
    setError('');
    try {
      await api('/reviews/' + id, 'PUT', { status });
      loadReviews();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Reviews</h1>
      <p className="muted">Customers review a cleaning after it is completed. Approve a review to show it on the home page.</p>

      {error && <p className="alert alert-error">{error}</p>}
      {reviews.length === 0 && <p className="muted">No reviews yet.</p>}

      {reviews.map((r) => (
        <div key={r._id} className="card">
          <div className="card-top">
            <div>
              <div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
              <p className="muted small">
                {r.authorName} · {r.service?.name.en} · {new Date(r.createdAt).toLocaleDateString('en-GB')}
              </p>
            </div>
            <span className={'badge badge-' + r.status}>{r.status}</span>
          </div>
          {r.comment && <p>{r.comment}</p>}
          <div className="actions">
            {r.status !== 'approved' && (
              <button className="btn btn-small" onClick={() => changeStatus(r._id, 'approved')}>Approve</button>
            )}
            {r.status !== 'rejected' && (
              <button className="btn btn-light btn-small" onClick={() => changeStatus(r._id, 'rejected')}>Reject</button>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
