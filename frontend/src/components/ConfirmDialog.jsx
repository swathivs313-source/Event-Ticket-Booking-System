import { Button } from "./ui.jsx";
import Modal from "./Modal.jsx";

/** "Are you sure?" dialog; `busy` disables the buttons while the request runs. */
export default function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = "Keep it", busy, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-ink-soft">{children}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Working..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
