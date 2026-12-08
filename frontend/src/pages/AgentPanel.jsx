export default function AgentPanel() {
  return (
    <section className="page-container">
      <div className="card">
        <h1>Agent Operations Panel</h1>
        <p className="muted">
          Authorized delivery agent workspace for hub operations and parcel status updates.
        </p>

        <div className="placeholder-box">
          <h2>Parcel Status Updates</h2>
          <p>
            Select a parcel by ID via <code>PATCH /api/v1/parcels/:id/status</code>{' '}
            to advance shipments along{' '}
            <code>booked → in-transit → out-for-delivery → delivered</code>, or
            toggle hub operational status via <code>PATCH /api/v1/hubs/:id</code>.
          </p>
        </div>
      </div>
    </section>
  );
}

