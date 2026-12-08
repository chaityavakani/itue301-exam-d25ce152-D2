import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };
  const homePath = role === 'admin'
    ? '/admin'
    : role === 'agent'
      ? '/agent'
      : '/my-parcels';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? homePath : '/'} className="brand">
          <span className="brand-dot" />
          SwiftParcel
        </Link>

        <nav className="nav-links">
          {!token ? (
            <Link to="/" className="nav-link">
              Login
            </Link>
          ) : (
            <>
              {role === 'customer' && (
                <>
                  <Link to="/book" className="nav-link">
                    Book Parcel
                  </Link>
                  <Link to="/my-parcels" className="nav-link">
                    My Parcels
                  </Link>
                </>
              )}
              {role === 'agent' && (
                <Link to="/agent" className="nav-link nav-link-agent">
                  Agent Panel
                </Link>
              )}
              {role === 'admin' && (
                <Link to="/admin" className="nav-link nav-link-agent">
                  Admin Panel
                </Link>
              )}
              <span className="nav-user">
                {customer?.name || customer?.email} ({role})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

