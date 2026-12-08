import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'parcels', label: 'Parcels' },
  { id: 'hubs', label: 'Hubs' },
  { id: 'customers', label: 'Customers' },
];
const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
const ROLES = ['customer', 'agent', 'admin'];

function fetchAdminData(token) {
  return Promise.all([
    apiFetch('admin/overview', { token }),
    apiFetch('admin/parcels', { token }),
    apiFetch('admin/hubs', { token }),
    apiFetch('admin/customers', { token }),
  ]);
}

function nextParcelStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  return index >= 0 ? STATUS_FLOW[index + 1] : null;
}

function displayDate(value) {
  return value ? new Date(value).toLocaleDateString() : '—';
}

export default function AdminPanel() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [roleDrafts, setRoleDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setLoading(true);
      setError('');
      setNotice('');
    }
    try {
      const [overviewResponse, parcelsResponse, hubsResponse, customersResponse] =
        await fetchAdminData(token);
      setOverview(overviewResponse.data);
      setParcels(parcelsResponse.data);
      setHubs(hubsResponse.data);
      setCustomers(customersResponse.data);
      setRoleDrafts(
        Object.fromEntries(
          customersResponse.data.map((item) => [item._id, item.role]),
        ),
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        requestError.status === 403
          ? 'Admin access is required to view this dashboard.'
          : requestError.message || 'Unable to load admin dashboard.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    let active = true;
    fetchAdminData(token)
      .then(([overviewResponse, parcelsResponse, hubsResponse, customersResponse]) => {
        if (!active) return;
        setOverview(overviewResponse.data);
        setParcels(parcelsResponse.data);
        setHubs(hubsResponse.data);
        setCustomers(customersResponse.data);
        setRoleDrafts(
          Object.fromEntries(
            customersResponse.data.map((item) => [item._id, item.role]),
          ),
        );
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(
          requestError.status === 403
            ? 'Admin access is required to view this dashboard.'
            : requestError.message || 'Unable to load admin dashboard.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const runAction = async (id, action, successMessage) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await action();
      await loadDashboard(true);
      setNotice(successMessage);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'The requested change failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleAdvanceParcel = (parcel) => {
    const status = nextParcelStatus(parcel.status);
    if (!status) return;
    return runAction(
      parcel._id,
      () =>
        apiFetch(`parcels/${parcel._id}/status`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ status }),
        }),
      `Parcel ${parcel.trackingId} advanced to ${status}.`,
    );
  };

  const handleToggleHub = (hub) =>
    runAction(
      hub._id,
      () => apiFetch(`hubs/${hub._id}`, { method: 'PATCH', token }),
      `${hub.name} operational status updated.`,
    );

  const handleSaveRole = (item) => {
    const role = roleDrafts[item._id];
    if (item._id === customer?._id && role !== 'admin') {
      setError('You cannot remove your own admin role.');
      return;
    }
    return runAction(
      item._id,
      () =>
        apiFetch(`admin/customers/${item._id}/role`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ role }),
        }),
      `Updated ${item.email} to ${role}.`,
    );
  };

  const handleRefresh = () => {
    setError('');
    setNotice('');
    loadDashboard(true);
  };

  return (
    <section className="page-container admin-dashboard">
      <div className="page-header">
        <div>
          <h1>SwiftParcel Admin</h1>
          <p className="muted">Manage parcel operations, hubs, and user roles.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleRefresh}
          disabled={loading}
        >
          Refresh data
        </button>
      </div>

      <nav className="admin-tabs" aria-label="Admin sections">
        {SECTIONS.map((item) => (
          <button
            type="button"
            key={item.id}
            className={`admin-tab ${section === item.id ? 'active' : ''}`}
            aria-pressed={section === item.id}
            onClick={() => setSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {loading && <div className="loading-banner">Loading admin data…</div>}

      {!loading && !error && section === 'overview' && overview && (
        <div className="admin-section">
          <div className="admin-stat-grid">
            <article className="admin-stat-card">
              <span>Total parcels</span>
              <strong>{overview.totals.parcels}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Customers and staff</span>
              <strong>{overview.totals.customers}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Hubs</span>
              <strong>{overview.totals.hubs}</strong>
            </article>
          </div>

          <article className="card admin-card">
            <h2>Parcel status summary</h2>
            {overview.statusCounts.length === 0 ? (
              <p className="muted">No parcels have been booked yet.</p>
            ) : (
              <div className="admin-status-list">
                {overview.statusCounts.map((item) => (
                  <div className="admin-status-row" key={item.status}>
                    <span>{item.status}</span>
                    <strong>{item.count}</strong>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="card admin-card">
            <h2>Recent parcels</h2>
            {overview.recentParcels.length === 0 ? (
              <p className="muted">No recent parcel activity.</p>
            ) : (
              <div className="admin-record-list">
                {overview.recentParcels.map((parcel) => (
                  <div className="admin-record" key={parcel._id}>
                    <div>
                      <strong>{parcel.trackingId}</strong>
                      <span>
                        {parcel.destinationCity} · {parcel.customerId?.name || 'Unknown customer'}
                      </span>
                    </div>
                    <span className="admin-record-status">{parcel.status}</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      )}

      {!loading && !error && section === 'parcels' && (
        <div className="admin-section">
          {parcels.length === 0 ? (
            <div className="placeholder-box">No parcels have been booked yet.</div>
          ) : (
            <div className="admin-record-list">
              {parcels.map((parcel) => {
                const nextStatus = nextParcelStatus(parcel.status);
                return (
                  <article className="card admin-record-card" key={parcel._id}>
                    <div className="admin-record">
                      <div>
                        <strong>{parcel.trackingId}</strong>
                        <span>
                          {parcel.destinationCity} · {parcel.weightKg} kg · {parcel.serviceType}
                        </span>
                        <span>
                          Customer: {parcel.customerId?.name || 'Unknown'} ({parcel.customerId?.email || '—'})
                        </span>
                        <span>
                          Origin: {parcel.originHubId?.name || 'Unknown hub'} · Booked {displayDate(parcel.createdAt)}
                        </span>
                      </div>
                      <span className="admin-record-status">{parcel.status}</span>
                    </div>
                    {nextStatus && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === parcel._id}
                        onClick={() => handleAdvanceParcel(parcel)}
                      >
                        {busyId === parcel._id ? 'Updating…' : `Advance to ${nextStatus}`}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!loading && !error && section === 'hubs' && (
        <div className="admin-section">
          {hubs.length === 0 ? (
            <div className="placeholder-box">No hubs are configured.</div>
          ) : (
            <div className="admin-record-list">
              {hubs.map((hub) => (
                <article className="card admin-record-card" key={hub._id}>
                  <div className="admin-record">
                    <div>
                      <strong>{hub.name}</strong>
                      <span>{hub.city} · {hub.pincode}</span>
                    </div>
                    <span className={`admin-operational ${hub.isOperational ? 'is-open' : 'is-closed'}`}>
                      {hub.isOperational ? 'Operational' : 'Not operational'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busyId === hub._id}
                    onClick={() => handleToggleHub(hub)}
                  >
                    {busyId === hub._id
                      ? 'Updating…'
                      : hub.isOperational
                        ? 'Pause operations'
                        : 'Resume operations'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && !error && section === 'customers' && (
        <div className="admin-section">
          {customers.length === 0 ? (
            <div className="placeholder-box">No registered users yet.</div>
          ) : (
            <div className="admin-record-list">
              {customers.map((item) => {
                const isCurrentAdmin = item._id === customer?._id;
                return (
                  <article className="card admin-record-card" key={item._id}>
                    <div className="admin-record">
                      <div>
                        <strong>{item.name}</strong>
                        <span>{item.email} · {item.phone || 'No phone listed'}</span>
                        <span>Joined {displayDate(item.createdAt)}</span>
                      </div>
                      <label className="admin-role-field">
                        <span>Role</span>
                        <select
                          className="filter-select"
                          value={roleDrafts[item._id] || item.role}
                          disabled={isCurrentAdmin || busyId === item._id}
                          onChange={(event) =>
                            setRoleDrafts((current) => ({
                              ...current,
                              [item._id]: event.target.value,
                            }))
                          }
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>{role}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={
                        isCurrentAdmin ||
                        busyId === item._id ||
                        roleDrafts[item._id] === item.role
                      }
                      onClick={() => handleSaveRole(item)}
                    >
                      {busyId === item._id ? 'Saving…' : 'Save role'}
                    </button>
                    {isCurrentAdmin && (
                      <span className="muted admin-self-note">Your own admin role is protected.</span>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
