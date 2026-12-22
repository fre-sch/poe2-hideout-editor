/** A line in the sidebar that stands until it is dismissed. */
export function Message({ text, error = false, onDismiss }) {
  return (
    <div
      class={`sidebar-item message ${error ? "message-error" : ""}`}
      role="status"
    >
      <p>{text}</p>
      <button
        type="button"
        class="btn-close btn-close-white"
        aria-label="Dismiss"
        onClick={onDismiss}
      ></button>
    </div>
  );
}
