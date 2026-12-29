
function StatusCard({ title, status, description }) {
  return (
    <div className="status-card">
      <div className="status-card-header">
        <h3>{title}</h3>
        <span className={`status-badge ${status}`}>
          {status}
        </span>
      </div>

      <p>{description}</p>
    </div>
  );
}

export default StatusCard;
