export default function Notice({ title, text, children, showHome = true }) {
  return (
    <div className="home">
      <h1>{title}</h1>
      {text && <p className="subtitle">{text}</p>}
      {children}
      {showHome && (
        <p style={{ marginTop: 16 }}>
          <a href="/">Back to home</a>
        </p>
      )}
    </div>
  );
}