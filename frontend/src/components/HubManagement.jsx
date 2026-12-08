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

  return (
    <section className="card hub-management" aria-labelledby="hub-management-title">
      <div className="hub-management-heading">
        <div>
          <h2 id="hub-management-title">Hub operations</h2>
          <p className="muted">Add, edit, pause, resume, or archive hubs.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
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

      {showForm && (
        <form className="hub-form" onSubmit={handleFormSubmit}>
          <h3>{editingHubId ? 'Edit hub details' : 'Add an operational hub'}</h3>
          <label className="field">
            <span>Hub name</span>
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              maxLength={100}
              required
            />
          </label>
          <div className="form-row">
            <label className="field">
              <span>City</span>
              <input
                value={form.city}
                onChange={(event) => setForm((current) => ({ ...current, city: event.target.value }))}
                maxLength={80}
                required
              />
            </label>
            <label className="field">
              <span>6-digit pincode</span>
              <input
                value={form.pincode}
                onChange={(event) => setForm((current) => ({ ...current, pincode: event.target.value }))}
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
              />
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
        <div className="hub-list">
          {hubs.map((hub) => (
            <article className="hub-card" key={hub._id}>
              <div className="hub-card-details">
                <strong>{hub.name}</strong>
                <span>{hub.city} · {hub.pincode}</span>
                <span
                  className={`admin-operational ${
                    hub.isArchived
                      ? 'is-archived'
                      : hub.isOperational
                        ? 'is-open'
                        : 'is-closed'
                  }`}
                >
                  {hub.isArchived
                    ? 'Archived'
                    : hub.isOperational
                      ? 'Operational'
                      : 'Not operational'}
                </span>
              </div>
              <div className="hub-card-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={Boolean(busyHubId)}
                  onClick={() => handleEdit(hub)}
                >
                  Edit
                </button>
                {!hub.isArchived && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={Boolean(busyHubId)}
                    onClick={() => handleHubAction(hub, 'operational')}
                  >
                    {busyHubId === hub._id
                      ? 'Updating…'
                      : hub.isOperational
                        ? 'Pause'
                        : 'Resume'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={Boolean(busyHubId)}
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
    </section>
  );
}
