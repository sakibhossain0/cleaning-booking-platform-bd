import { Link, NavLink, useNavigate } from 'react-router-dom';

// The bar at the top of every page. It gets the user, the text (t) and two functions from App.jsx.
export default function Navbar({ user, t, onLogout, onChangeLanguage }) {
  const navigate = useNavigate();
  const isAdmin = user && user.role === 'admin';

  function logout() {
    onLogout();
    navigate('/'); // back to the home page
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="logo">
          <span className="logo-mark">C</span>
          CleanDhaka
        </Link>

        <nav className="nav-links">
          <NavLink to="/services" className="nav-link">{t.services}</NavLink>
          <NavLink to="/contact" className="nav-link">{t.contact}</NavLink>
          {user && !isAdmin && <NavLink to="/my-bookings" className="nav-link">{t.myBookings}</NavLink>}
          {isAdmin && <NavLink to="/admin" className="nav-link">{t.admin}</NavLink>}
        </nav>

        <div className="nav-user">
          {/* English / Bangla switch. The button shows the other language. */}
          <button className="btn btn-light btn-small" onClick={onChangeLanguage}>{t.otherLanguage}</button>

          {user ? (
            <>
              <NavLink to="/account" className="nav-link">{user.name}</NavLink>
              <button className="btn btn-light" onClick={logout}>{t.logout}</button>
            </>
          ) : (
            <NavLink to="/login" className="nav-link">{t.login}</NavLink>
          )}

          {!isAdmin && <Link to="/book" className="btn">{t.bookNow}</Link>}
        </div>
      </div>
    </header>
  );
}
