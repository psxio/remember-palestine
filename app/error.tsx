"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#0a0a0a", fontFamily: "'DM Sans', sans-serif", padding: "2rem" }}>
      <div style={{ textAlign: "center", maxWidth: 400 }}>
        <h2 style={{ color: "#e5e5e5", fontSize: "1.2rem", marginBottom: "1rem" }}>Something went wrong</h2>
        <p style={{ color: "#737373", fontSize: "0.9rem", marginBottom: "1.5rem" }}>{error.message}</p>
        <button onClick={reset} style={{ padding: "10px 24px", background: "#dc2626", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", fontSize: "0.9rem" }}>Try again</button>
      </div>
    </div>
  );
}
