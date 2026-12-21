import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatDate, formatTaka } from '../format.js';
import text from '../text.js';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/dashboard')
      .then((result) => setData(result))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!data) return <p className="muted">Loading...</p>;

  // The number cards at the top. Each one links to the page where the admin can act on it.
  const stats = [
    { label: 'Bookings today', value: data.bookingsToday, link: '/admin/bookings' },
    { label: 'Money received this month', value: formatTaka(data.revenueThisMonth), link: '/admin/bookings' },
    { label: 'Jobs without cleaners', value: data.withoutCleaners, link: '/admin/bookings' },
    { label: 'Completed, not paid yet', value: data.notPaidYet, link: '/admin/bookings' },
    { label: 'New messages', value: data.newMessages, link: '/admin/messages' },
    { label: 'Reviews to check', value: data.reviewsToCheck, link: '/admin/reviews' },
    { label: 'Customers', value: data.customers, link: '/admin/customers' },
  ];

  return (
    <>
      <h1>Dashboard</h1>

      <div className="stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.link} className="card stat">
            <span className="muted small">{s.label}</span>
            <b>{s.value}</b>
          </Link>
        ))}
      </div>

      <div className="card">
        <h2>How customers paid this month</h2>
        {Object.keys(data.revenueByMethod).map((method) => {
          // The bar's width is this method's share of the month's money
          const share = data.revenueThisMonth ? (data.revenueByMethod[method] / data.revenueThisMonth) * 100 : 0;
          return (
            <div key={method} className="bar-row">
              <span>{text.en.methods[method]}</span>
              <div className="bar">
                <div className="bar-fill" style={{ width: share + '%' }} />
              </div>
              <span>{formatTaka(data.revenueByMethod[method])}</span>
            </div>
          );
        })}
      </div>

      <h2>Next jobs</h2>
      {data.nextJobs.length === 0 && <p className="muted">No upcoming jobs.</p>}
      {data.nextJobs.length > 0 && (
        <div className="card table-card">
          <table className="admin-table">
            <thead>
              <tr><th>When</th><th>Service</th><th>Area</th><th>Cleaners</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.nextJobs.map((b) => (
                <tr key={b._id}>
                  <td>{formatDate(b.startAt)}</td>
                  <td>{b.serviceName}</td>
                  <td>{b.address.areaName}</td>
                  <td>{b.assignedCleaners.length} of {b.cleanersCount}</td>
                  <td><span className={'badge badge-' + b.status}>{text.en.status[b.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
