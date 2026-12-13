import "@testing-library/jest-dom/vitest";

// jsdom doesn't implement <dialog> methods; emulate the parts the app uses.
HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};
