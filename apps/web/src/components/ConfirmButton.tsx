"use client";

import { useFormStatus } from "react-dom";

/** Submit button that asks first, for actions that restart the server. */
export function ConfirmButton({
  confirm,
  children,
  pending = "Working…",
  className,
  name,
  value,
}: {
  confirm?: string;
  name?: string;
  value?: string;
  children: React.ReactNode;
  pending?: string;
  className?: string;
}) {
  const { pending: busy } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={busy}
      className={className}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {busy ? pending : children}
    </button>
  );
}
