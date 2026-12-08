import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const EMPTY_FORM = { name: '', city: '', pincode: '' };

export default function HubManagement({ onSummaryChange }) {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyHubId, setBusyHubId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingHubId, setEditingHubId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const publishHubs = useCallback((items) => {
    setHubs(items);
    onSummaryChange?.({
      total: items.length,
      operational: items.filter((hub) => hub.isOperational && !hub.isArchived).length,
    });
  }, [onSummaryChange]);

  useEffect(() => {
    let active = true;
    apiFetch('hubs/manage', { token })
      .then((response) => {
        if (active) publishHubs(response.data);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(requestError.message || 'Unable to load hubs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, logout, navigate, publishHubs]);

  const refreshHubs = async () => {
    const response = await apiFetch('hubs/manage', { token });
    publishHubs(response.data);
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingHubId('');
    setShowForm(false);
  };

  const handleOpenCreate = () => {
    setForm(EMPTY_FORM);
    setEditingHubId('');
    setShowForm((current) => !current);
    setError('');
    setNotice('');
  };

  const handleEdit = (hub) => {
    setForm({ name: hub.name, city: hub.city, pincode: hub.pincode });
    setEditingHubId(hub._id);
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const editing = Boolean(editingHubId);
      const response = await apiFetch(
        editing ? `hubs/${editingHubId}` : 'hubs',
        {
          method: editing ? 'PUT' : 'POST',
          token,
          body: JSON.stringify(form),
        },
      );
      await refreshHubs();
      setNotice(
        editing
          ? `${response.data.name} details saved.`
          : `${response.data.name} added as an operational hub.`,
      );
      resetForm();
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to save this hub.');
    } finally {
      setSaving(false);
    }
  };

  const handleHubAction = async (hub, action) => {
    setBusyHubId(hub._id);
    setError('');
    setNotice('');
    try {
      if (action === 'operational') {
        await apiFetch(`hubs/${hub._id}`, { method: 'PATCH', token });
      } else {
        await apiFetch(`hubs/${hub._id}/archive`, { method: 'PATCH', token });
      }
      await refreshHubs();
      setNotice(
        action === 'operational'
          ? `${hub.name} operational status updated.`
          : hub.isArchived
            ? `${hub.name} restored. It remains non-operational until resumed.`
            : `${hub.name} archived and removed from booking options.`,
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to update this hub.');
    } finally {
      setBusyHubId('');
    }
  };

  const operationalCount = hubs.filter(
    (hub) => hub.isOperational && !hub.isArchived,
  ).length;
  const archivedCount = hubs.filter((hub) => hub.isArchived).length;
  const filteredHubs = hubs.filter((hub) => {
    const searchText = `${hub.name} ${hub.city} ${hub.pincode}`.toLowerCase();
    const matchesSearch = searchText.includes(search.trim().toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'operational' && hub.isOperational && !hub.isArchived) ||
      (statusFilter === 'paused' && !hub.isOperational && !hub.isArchived) ||
      (statusFilter === 'archived' && hub.isArchived);
    return matchesSearch && matchesStatus;
  });

  return (
    <section className="card hub-management" aria-labelledby="hub-management-title">
      <div className="hub-management-heading">
        <div className="hub-heading-copy">
          <span className="hub-heading-icon" aria-hidden="true">H</span>
          <div>
            <span className="hub-eyebrow">NETWORK SETTINGS</span>
          <h2 id="hub-management-title">Hub operations</h2>
            <p className="hub-description">
              Manage locations, booking availability, and archived hubs.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary hub-add-button"
          onClick={handleOpenCreate}
        >
          {showForm
            ? editingHubId
              ? 'Cancel edit'
              : 'Close form'
            : 'Add hub'}
        </button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {loading && <div className="loading-banner">Loading hubs…</div>}

      <div className="hub-summary-grid">
        <article className="hub-summary-card">
          <span className="hub-summary-icon hub-summary-icon-total" aria-hidden="true">01</span>
          <div><span>Total hubs</span><strong>{hubs.length}</strong></div>
        </article>
        <article className="hub-summary-card">
          <span className="hub-summary-icon hub-summary-icon-open" aria-hidden="true">02</span>
          <div><span>Open for booking</span><strong>{operationalCount}</strong></div>
        </article>
        <article className="hub-summary-card">
          <span className="hub-summary-icon hub-summary-icon-archived" aria-hidden="true">03</span>
          <div><span>Archived</span><strong>{archivedCount}</strong></div>
        </article>
      </div>

      {showForm && (
        <form className="hub-form" onSubmit={handleFormSubmit}>
          <div className="hub-form-heading">
              <div>
                <span className="hub-eyebrow">{editingHubId ? 'UPDATE LOCATION' : 'NEW LOCATION'}</span>
                <h3>{editingHubId ? 'Edit hub details' : 'Add an operational hub'}</h3>
                <p>
                  {editingHubId
                    ? 'Update this hub’s location information.'
                    : 'New hubs are open for bookings as soon as they are saved.'}
                </p>
              </div>
          </div>
          <div className="hub-form-fields">
            <label className="field">
                <span>Hub name</span>
              <input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="Ahmedabad Central Hub"
                  maxLength={100}
                required
              />
            </label>
            <label className="field">
                <span>City</span>
              <input
                  value={form.city}
                  onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                  placeholder="Ahmedabad"
                  maxLength={80}
                  required
                />
              </label>
              <label className="field">
                <span>PIN code</span>
                <input
                  value={form.pincode}
                  onChange={(event) => setForm((current) => ({ ...current, pincode: event.target.value }))}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                  placeholder="380001"
                  aria-describedby="hub-pincode-help"
                required
              />
                <small id="hub-pincode-help">Enter exactly 6 digits.</small>
            </label>
          </div>
          <div className="hub-form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingHubId ? 'Save changes' : 'Add operational hub'}
            </button>
            {editingHubId && (
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        </form>
      )}

      {!loading && hubs.length === 0 && (
        <div className="placeholder-box">No hubs are configured yet.</div>
      )}

      {!loading && hubs.length > 0 && (
        <>
          <div className="hub-toolbar">
            <label className="hub-search">
              <span className="sr-only">Search hubs</span>
              <span className="hub-search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by hub, city, or PIN code"
              />
            </label>
            <label className="hub-filter">
              <span className="sr-only">Filter hubs</span>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All hubs</option>
                <option value="operational">Operational</option>
                <option value="paused">Not operational</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <span className="hub-result-count">
              {filteredHubs.length} of {hubs.length} hubs
            </span>
          </div>

          {filteredHubs.length === 0 ? (
            <div className="hub-empty-state">
              <span className="hub-empty-icon" aria-hidden="true">⌕</span>
              <strong>No hubs match your search</strong>
              <span>Try another name, city, PIN code, or status filter.</span>
            </div>
          ) : (
            <div className="hub-list">
              {filteredHubs.map((hub) => (
            <article className="hub-card" key={hub._id}>
              <div className="hub-card-top">
                <span className="hub-location-icon" aria-hidden="true">
                  {hub.city.slice(0, 1).toUpperCase()}
                </span>
                <span
                  className={`hub-status ${
                    hub.isArchived
                      ? 'is-archived'
                      : hub.isOperational
                        ? 'is-open'
                        : 'is-closed'
                  }`}
                >
                  <span className="hub-status-dot" />
                  {hub.isArchived
                    ? 'Archived'
                    : hub.isOperational
                      ? 'Operational'
                      : 'Paused'}
                </span>
              </div>
              <div className="hub-card-details">
                <h3>{hub.name}</h3>
                <p>{hub.city}</p>
                <div className="hub-pincode">
                  <span>PIN CODE</span>
                  <strong>{hub.pincode}</strong>
                </div>
              </div>
              <div className="hub-card-actions">
                <button
                  type="button"
                  className="hub-action-button"
                  disabled={Boolean(busyHubId) || saving}
                  onClick={() => handleEdit(hub)}
                >
                  Edit details
                </button>
                {!hub.isArchived && (
                  <button
                    type="button"
                    className="hub-action-button"
                    disabled={Boolean(busyHubId) || saving}
                    onClick={() => handleHubAction(hub, 'operational')}
                  >
                    {busyHubId === hub._id
                      ? 'Updating…'
                      : hub.isOperational
                        ? 'Pause hub'
                        : 'Resume hub'}
                  </button>
                )}
                <button
                  type="button"
                  className={`hub-action-button ${
                    hub.isArchived ? 'hub-action-restore' : 'hub-action-archive'
                  }`}
                  disabled={Boolean(busyHubId) || saving}
                  onClick={() => handleHubAction(hub, 'archive')}
                >
                  {busyHubId === hub._id
                    ? 'Updating…'
                    : hub.isArchived
                      ? 'Restore'
                      : 'Archive'}
                </button>
              </div>
            </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
