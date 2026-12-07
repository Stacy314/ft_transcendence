export default function Card({ children, className = '' }) {
  return (
    <div className={`text-foreground bg-surface rounded-2xl p-5 shadow-card ${className}`}>
      {children}
    </div>
  );
}