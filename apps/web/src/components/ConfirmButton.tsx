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
  disabled = false,
}: {
  confirm?: string;
  name?: string;
  value?: string;
  children: React.ReactNode;
  pending?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending: busy } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={busy || disabled}
      className={className}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {busy ? pending : children}
    </button>
  );
}
