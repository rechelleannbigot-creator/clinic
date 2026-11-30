function SectionCard({ title, icon: Icon, action, children, className = "" }) {
  return (
    <section className={`sdash-card ${className}`}>
      <div className="sdash-card-head">
        <h2>{Icon && <Icon size={19} aria-hidden="true" />} {title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default SectionCard;
