import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useReadingList } from '../context/ReadingListContext';

export default function Navbar() {
  const { user, token, logout } = useAuth();
  const { count } = useReadingList();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="header-container">
        <Link to="/" className="site-brand">
          <span className="brand-logo" aria-hidden="true">📖</span>
          <div className="brand-text">
            <span className="brand-title">Athenaeum</span>
            <span className="brand-tagline">Patron Library Catalog</span>
          </div>
        </Link>

        <nav className="site-nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Browse Catalog
          </NavLink>

          <NavLink
            to="/reading-list"
            className={({ isActive }) => `nav-link nav-badge-link ${isActive ? 'active' : ''}`}
          >
            Reading List
            <span className="nav-count-badge">{count}</span>
          </NavLink>

          <NavLink
            to="/spaces/book"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Book Space
          </NavLink>

          {user?.role === 'LIBRARIAN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin
            </NavLink>
          )}

          {token ? (
            <div className="nav-user-group">
              <span className="nav-user-name">{user?.name || user?.email || 'Patron'}</span>
              <button type="button" className="nav-logout-btn" onClick={handleLogout}>
                Sign Out
              </button>
            </div>
          ) : (
            <div className="nav-auth-group">
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Sign In
              </NavLink>
              <NavLink to="/register" className="nav-primary-btn">
                Register
              </NavLink>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
