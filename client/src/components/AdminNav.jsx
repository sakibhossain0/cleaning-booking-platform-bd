import { NavLink } from 'react-router-dom';

// The menu on the left of every admin page
const LINKS = [
  { to: '/admin', label: 'Dashboard' },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/services', label: 'Services' },
  { to: '/admin/cleaners', label: 'Cleaners' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/areas', label: 'Areas' },
  { to: '/admin/promotions', label: 'Promo codes' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/messages', label: 'Messages' },
  { to: '/admin/settings', label: 'Settings' },
];

export default function AdminNav() {
  return (
    <nav className="admin-nav">
      {LINKS.map((link) => (
        // "end": the Dashboard link (/admin) is only highlighted on /admin itself
        <NavLink key={link.to} to={link.to} end className="admin-link">
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
