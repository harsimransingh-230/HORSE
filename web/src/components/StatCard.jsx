export default function StatCard({ label, value, note, icon: Icon, tone = 'sage' }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={20} /></div>
      <div><p className="stat-label">{label}</p><div className="stat-value">{value}</div><p className="stat-note">{note}</p></div>
    </article>
  );
}
