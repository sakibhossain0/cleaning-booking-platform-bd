import { Link, NavLink, useNavigate } from 'react-router-dom';

// The bar at the top of every page. It gets the user and the logout function from App.jsx.
export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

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
          <NavLink to="/services" className="nav-link">Services</NavLink>
          <NavLink to="/contact" className="nav-link">Contact</NavLink>

          {/* Only admins see these links */}
          {user && user.role === 'admin' && (
            <>
              <NavLink to="/admin/services" className="nav-link">Manage services</NavLink>
              <NavLink to="/admin/messages" className="nav-link">Messages</NavLink>
            </>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <NavLink to="/account" className="nav-link">{user.name}</NavLink>
              <button className="btn btn-light" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">Log in</NavLink>
              <Link to="/register" className="btn">Register</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
