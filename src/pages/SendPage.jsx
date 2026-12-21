export default function SendPage({ onBack }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "24px",
        backgroundColor: "#ffffff",
        boxSizing: "border-box",
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{
          padding: "8px 12px",
          border: "1px solid #d1d5db",
          borderRadius: "8px",
          backgroundColor: "#ffffff",
          color: "#111827",
          cursor: "pointer",
        }}
      >
        ← 戻る
      </button>
      <h1
        style={{
          marginTop: "20px",
          fontSize: "20px",
          color: "#111827",
        }}
      >
        送金画面
      </h1>
    </main>
  );
}