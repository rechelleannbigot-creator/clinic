function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <article className="sdash-stat">
      <div className="sdash-icon" aria-hidden="true"><Icon size={24} /></div>
      <div>
        <h3>{label}</h3>
        <p className="sdash-stat-value">{value}</p>
        {hint && <span>{hint}</span>}
      </div>
    </article>
  );
}

export default StatCard;
