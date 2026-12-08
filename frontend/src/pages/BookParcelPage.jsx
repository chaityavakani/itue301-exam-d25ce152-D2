import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [bookedTrackingId, setBookedTrackingId] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('hubs')
      .then((response) => {
        if (active) {
          const operationalHubs = response.data.filter((hub) => hub.isOperational);
          setHubs(operationalHubs);
          setOriginHubId(operationalHubs[0]?._id || '');
        }
      })
      .catch((error) => {
        if (active) {
          setHubsError(error.message || 'Unable to load hubs.');
        }
      })
      .finally(() => {
        if (active) setHubsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Derived directly during render per charge rule:
  // ₹50 + ₹20 × weightKg; × 1.5 for express; rounded to nearest rupee.
  const parsedWeight = parseFloat(weightKg);
  const estimatedCharge =
    !Number.isNaN(parsedWeight) && parsedWeight > 0
      ? Math.round((50 + 20 * parsedWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setBookedTrackingId('');

    if (!originHubId || !destinationCity.trim() || Number.isNaN(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setFormError('Enter a destination city and a weight between 0.1 and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiFetch('parcels', {
        method: 'POST',
        token,
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        }),
      });
      setBookedTrackingId(response.data.trackingId);
    } catch (error) {
      if (error.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setFormError(error.message || 'Unable to book the parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="muted">
          Schedule a regional courier pickup from an operational SwiftParcel hub.
        </p>

        {formError && <div className="alert alert-error">{formError}</div>}
        {hubsError && <div className="alert alert-error">{hubsError}</div>}
        {bookedTrackingId && (
          <div className="alert alert-success">
            Parcel booked successfully! Tracking ID:{' '}
            <strong>{bookedTrackingId}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="field">
            <span>Origin Hub</span>
            <select
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading || hubs.length === 0}
              required
            >
              {hubs.map((hub) => (
                <option
                  key={hub._id}
                  value={hub._id}
                >
                  {hub.name} ({hub.city})
                </option>
              ))}
            </select>
          </label>
          {hubsLoading && <div className="loading-banner">Loading hubs…</div>}
          {!hubsLoading && hubs.length === 0 && !hubsError && (
            <div className="alert alert-error">No operational hubs are available.</div>
          )}

          <label className="field">
            <span>Destination City</span>
            <input
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="Vadodara"
              required
            />
          </label>

          <div className="form-row">
            <label className="field">
              <span>Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Service Type</span>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </label>
          </div>

          <div className="charge-preview">
            Estimated charge: <strong>₹{estimatedCharge}</strong>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || hubsLoading || hubs.length === 0}
          >
            {submitting ? 'Booking…' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </section>
  );
}

