import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import HubManagement from '../components/HubManagement';

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function nextStatus(status) {
  const currentIndex = STATUS_FLOW.indexOf(status);
  return currentIndex >= 0 ? STATUS_FLOW[currentIndex + 1] : null;
}

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [hubSummary, setHubSummary] = useState({ total: 0, operational: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch('agent/overview', { token })
      .then((response) => {
        if (!active) return;
        setParcels(response.data.parcels);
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
            ? 'Agent access is required to view operations.'
            : requestError.message || 'Unable to load agent operations.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, logout, navigate, refreshKey]);

  const handleAdvanceParcel = async (parcel) => {
    const status = nextStatus(parcel.status);
    if (!status) return;
    setBusyId(parcel._id);
    setError('');
    setNotice('');
    try {
      const response = await apiFetch(`parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      setParcels((current) =>
        current.map((item) =>
          item._id === parcel._id
            ? { ...item, status: response.data.status }
            : item,
        ),
      );
      setNotice(`${parcel.trackingId} advanced to ${status}.`);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to update this parcel.');
    } finally {
      setBusyId('');
    }
  };

  const activeParcels = parcels.filter(
    (parcel) => parcel.status !== 'delivered' && parcel.status !== 'cancelled',
  ).length;
  const updateHubSummary = useCallback((summary) => {
    setHubSummary(summary);
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    setNotice('');
    setRefreshKey((current) => current + 1);
  };

  return (
    <section className="page-container agent-dashboard">
      <div className="page-header">
        <div>
          <h1>Agent Operations Panel</h1>
          <p className="muted">
            Manage parcel progress and hub operations.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={loading}
          onClick={handleRefresh}
        >
          Refresh activity
        </button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {loading && <div className="loading-banner">Loading agent operations…</div>}

      {!loading && !error && (
        <>
          <div className="agent-metrics">
            <article className="admin-stat-card">
              <span>Active parcels</span>
              <strong>{activeParcels}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Total parcels</span>
              <strong>{parcels.length}</strong>
            </article>
            <article className="admin-stat-card">
              <span>Operational hubs</span>
              <strong>{hubSummary.operational} / {hubSummary.total}</strong>
            </article>
          </div>

          <div className="agent-sections">
            <section className="card agent-section">
              <div className="agent-section-heading">
                <div>
                  <h2>Parcel activity</h2>
                  <p className="muted">Advance each shipment one status at a time.</p>
                </div>
                <span className="admin-record-status">{parcels.length} total</span>
              </div>

              {parcels.length === 0 ? (
                <div className="placeholder-box">
                  No parcel activity yet. Customer bookings will appear here.
                </div>
              ) : (
                <div className="agent-work-list">
                  {parcels.map((parcel) => {
                    const followingStatus = nextStatus(parcel.status);
                    return (
                      <article className="agent-work-card" key={parcel._id}>
                        <div className="agent-work-heading">
                          <div>
                            <span className="parcel-tracking-label">Tracking ID</span>
                            <strong className="parcel-tracking-id">{parcel.trackingId}</strong>
                          </div>
                          <span className="admin-record-status">{parcel.status}</span>
                        </div>
                        <div className="agent-work-details">
                          <span><strong>Destination:</strong> {parcel.destinationCity}</span>
                          <span><strong>Customer:</strong> {parcel.customerId?.name || 'Unknown'}</span>
                          <span><strong>Origin:</strong> {parcel.originHubId?.name || 'Unknown hub'}</span>
                          <span><strong>Parcel:</strong> {parcel.weightKg} kg · {parcel.serviceType}</span>
                        </div>
                        {followingStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === parcel._id}
                            onClick={() => handleAdvanceParcel(parcel)}
                          >
                            {busyId === parcel._id
                              ? 'Updating…'
                              : `Advance to ${followingStatus}`}
                          </button>
                        ) : (
                          <p className="muted agent-final-status">
                            {parcel.status === 'cancelled'
                              ? 'This parcel was cancelled.'
                              : 'This parcel has been delivered.'}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <HubManagement onSummaryChange={updateHubSummary} />
          </div>
        </>
      )}
    </section>
  );
}
