import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import Register from './pages/Register.jsx';
import Login from './pages/Login.jsx';
import Account from './pages/Account.jsx';
import Services from './pages/Services.jsx';
import Contact from './pages/Contact.jsx';
import AdminServices from './pages/AdminServices.jsx';
import AdminMessages from './pages/AdminMessages.jsx';

export default function App() {
  // The logged-in user, or null. It is also saved in localStorage,
  // so refreshing the page does not log the user out.
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));

  // The Login and Register pages call this after the server says OK
  function handleLogin(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  const isAdmin = user && user.role === 'admin';

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />

      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register onLogin={handleLogin} />} />
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact user={user} />} />

          {/* Logged-in users only. Everyone else is sent to the login page. */}
          <Route path="/account" element={user ? <Account /> : <Navigate to="/login" />} />

          {/* Admins only */}
          <Route path="/admin/services" element={isAdmin ? <AdminServices /> : <Navigate to="/login" />} />
          <Route path="/admin/messages" element={isAdmin ? <AdminMessages /> : <Navigate to="/login" />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container">© 2026 CleanDhaka · Home and office cleaning in Dhaka, Bangladesh</div>
      </footer>
    </>
  );
}
