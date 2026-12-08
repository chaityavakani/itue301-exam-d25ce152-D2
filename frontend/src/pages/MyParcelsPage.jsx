import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    let active = true;
    apiFetch('parcels/my', { token })
      .then((response) => {
        if (active) setParcels(response.data);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    setError('');
    try {
      const response = await apiFetch(`parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      setParcels((current) =>
        current.map((item) =>
          item._id === parcel._id ? response.data : item
        )
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to cancel this parcel.');
    }
  };

  const filteredParcels = statusFilter === 'all'
    ? parcels
    : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="muted">Track your active and completed shipments.</p>
        </div>
        <label className="filter-bar">
          <span>Filter status</span>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In transit</option>
            <option value="out-for-delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading-banner">Loading your parcels…</div>}
      {!loading && !error && filteredParcels.length === 0 && (
        <div className="placeholder-box">No parcels match this filter.</div>
      )}
      <div className="parcel-grid">
        {filteredParcels.map((parcel) => (
          <ParcelCard
            key={parcel.trackingId}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}

