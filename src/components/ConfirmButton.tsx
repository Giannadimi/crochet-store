"use client";

import { useId, useRef, type ReactNode } from "react";

/** A submit button that asks first. Must be inside a form; `name` and `value` are sent once confirmed. */
export function ConfirmButton({ name, value, title, text, confirm, danger = false, disabled, className, children }: {
  name: string;
  value: string;
  title: string;
  text: string;
  /** Label of the button that goes ahead. */
  confirm: string;
  danger?: boolean;
  disabled?: boolean;
  className: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" disabled={disabled} className={className} onClick={() => dialog.current?.showModal()}>{children}</button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-xl bg-white p-6 text-ink shadow-xl backdrop:bg-black/40"
        // A click on the dialog element itself is a click on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <h2 id={`${id}-title`} className="break-words text-lg font-semibold">{title}</h2>
        <p id={`${id}-text`} className="mt-2 text-sm text-ink-soft">{text}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>Cancel</button>
          <button name={name} value={value} className={`btn-primary ${danger ? "bg-magenta-deep! hover:opacity-90" : ""}`} onClick={() => dialog.current?.close()}>
            {confirm}
          </button>
        </div>
      </dialog>
    </>
  );
}
