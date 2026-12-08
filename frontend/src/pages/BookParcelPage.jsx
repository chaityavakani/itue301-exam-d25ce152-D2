import { useState } from 'react';

const SAMPLE_HUBS = [
  { _id: 'hub-anand', name: 'Anand Central Hub', city: 'Anand', isOperational: true },
  { _id: 'hub-amd', name: 'Ahmedabad West Hub', city: 'Ahmedabad', isOperational: true },
  { _id: 'hub-surat', name: 'Surat Ring Hub', city: 'Surat', isOperational: false },
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(SAMPLE_HUBS[0]._id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [bookedTrackingId, setBookedTrackingId] = useState('');
  const [formError, setFormError] = useState('');

  // Derived directly during render per charge rule:
  // ₹50 + ₹20 × weightKg; × 1.5 for express; rounded to nearest rupee.
  const parsedWeight = parseFloat(weightKg);
  const estimatedCharge =
    !Number.isNaN(parsedWeight) && parsedWeight > 0
      ? Math.round((50 + 20 * parsedWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    setBookedTrackingId('');

    if (!destinationCity.trim() || Number.isNaN(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setFormError('Enter a destination city and a weight between 0.1 and 30 kg.');
      return;
    }

    const generatedId = `SP${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    setBookedTrackingId(generatedId);
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="muted">
          Schedule a regional courier pickup from an operational SwiftParcel hub.
        </p>

        {formError && <div className="alert alert-error">{formError}</div>}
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
            >
              {SAMPLE_HUBS.map((hub) => (
                <option
                  key={hub._id}
                  value={hub._id}
                  disabled={!hub.isOperational}
                >
                  {hub.name} ({hub.city})
                  {!hub.isOperational ? ' — Maintenance' : ''}
                </option>
              ))}
            </select>
          </label>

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

          <button type="submit" className="btn btn-primary">
            Confirm Booking
          </button>
        </form>
      </div>
    </section>
  );
}

