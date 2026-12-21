import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { api } from './api.js';
import text from './text.js';
import Navbar from './components/Navbar.jsx';
import AdminNav from './components/AdminNav.jsx';
import Home from './pages/Home.jsx';
import Services from './pages/Services.jsx';
import Book from './pages/Book.jsx';
import MyBookings from './pages/MyBookings.jsx';
import Contact from './pages/Contact.jsx';
import Register from './pages/Register.jsx';
import Login from './pages/Login.jsx';
import Account from './pages/Account.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminBookings from './pages/AdminBookings.jsx';
import AdminServices from './pages/AdminServices.jsx';
import AdminCleaners from './pages/AdminCleaners.jsx';
import AdminCustomers from './pages/AdminCustomers.jsx';
import AdminAreas from './pages/AdminAreas.jsx';
import AdminPromotions from './pages/AdminPromotions.jsx';
import AdminReviews from './pages/AdminReviews.jsx';
import AdminMessages from './pages/AdminMessages.jsx';
import AdminSettings from './pages/AdminSettings.jsx';

export default function App() {
  // The logged-in user, or null. It is also saved in localStorage,
  // so refreshing the page does not log the user out.
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
  // The language of the website: 'en' or 'bn'. It is saved too.
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');
  // Business details from the admin Settings page: hotline, WhatsApp number, address
  const [settings, setSettings] = useState({});
  const location = useLocation(); // the address of the page we are on

  // Load the business details once, when the website opens
  useEffect(() => {
    api('/settings')
      .then((data) => setSettings(data))
      .catch(() => {}); // the website still works without them
  }, []);

  // Start every new page at the top (the browser keeps the old scroll position otherwise)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Tell the browser which language the page is in (for the Bangla font and screen readers)
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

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

  function changeLanguage() {
    const newLang = lang === 'en' ? 'bn' : 'en';
    localStorage.setItem('lang', newLang);
    setLang(newLang);
  }

  const t = text[lang]; // every word of the customer pages, in the chosen language
  const isAdmin = user && user.role === 'admin';

  // Pages for logged-in users. Everyone else goes to the login page,
  // which remembers this page (state.from) and comes back to it after logging in.
  function loggedIn(page) {
    return user ? page : <Navigate to="/login" state={{ from: location.pathname + location.search }} />;
  }

  // Pages for admins only
  function adminOnly(page) {
    return isAdmin ? page : <Navigate to="/login" />;
  }

  const routes = (
    <Routes>
      <Route path="/" element={<Home t={t} lang={lang} />} />
      <Route path="/services" element={<Services t={t} lang={lang} />} />
      <Route path="/contact" element={<Contact t={t} user={user} settings={settings} />} />
      <Route path="/register" element={<Register t={t} onLogin={handleLogin} />} />
      <Route path="/login" element={<Login t={t} onLogin={handleLogin} />} />
      <Route path="/book" element={loggedIn(<Book t={t} lang={lang} settings={settings} />)} />
      <Route path="/my-bookings" element={loggedIn(<MyBookings t={t} lang={lang} />)} />
      <Route path="/account" element={loggedIn(<Account t={t} />)} />

      <Route path="/admin" element={adminOnly(<AdminDashboard />)} />
      <Route path="/admin/bookings" element={adminOnly(<AdminBookings />)} />
      <Route path="/admin/services" element={adminOnly(<AdminServices />)} />
      <Route path="/admin/cleaners" element={adminOnly(<AdminCleaners />)} />
      <Route path="/admin/customers" element={adminOnly(<AdminCustomers />)} />
      <Route path="/admin/areas" element={adminOnly(<AdminAreas />)} />
      <Route path="/admin/promotions" element={adminOnly(<AdminPromotions />)} />
      <Route path="/admin/reviews" element={adminOnly(<AdminReviews />)} />
      <Route path="/admin/messages" element={adminOnly(<AdminMessages />)} />
      <Route path="/admin/settings" element={adminOnly(<AdminSettings onSave={setSettings} />)} />
    </Routes>
  );

  return (
    <>
      <Navbar user={user} t={t} onLogout={handleLogout} onChangeLanguage={changeLanguage} />

      <main className="container">
        {/* Admin pages have a menu on the left */}
        {isAdmin && location.pathname.startsWith('/admin') ? (
          <div className="admin-layout">
            <AdminNav />
            <div>{routes}</div>
          </div>
        ) : (
          routes
        )}
      </main>

      {/* WhatsApp button on every page, once the admin has saved a WhatsApp number.
          wa.me needs the number without the +, like 8801712345678 */}
      {settings.whatsapp && (
        <a className="whatsapp" href={'https://wa.me/' + settings.whatsapp.slice(1)} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
      )}

      <footer className="footer">
        <div className="container">
          {t.footer}
          {settings.hotline && ` · ${t.hotline} ${settings.hotline}`}
        </div>
      </footer>
    </>
  );
}
