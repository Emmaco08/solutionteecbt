"use client";
import { EnvelopeOpen } from "@phosphor-icons/react";
import { useState } from "react";

export function CodeInput({
  value,
  onChange,
  length,
  email,
  reset = false,
}: {
  value: string;
  onChange: (value: string) => void;
  length: number;
  email: string;
  reset?: boolean;
}) {
  const [caret, setCaret] = useState(0);
  return (
    <div>
      <div className="hub-recipient">
        <EnvelopeOpen weight="duotone" size={31} className="shrink-0" />
        <div className="min-w-0">
          <p className="text-xs">{reset ? "If your account exists, check" : "Check your inbox"}</p>
          <strong className="break-all text-sm text-foreground">{email.trim()}</strong>
        </div>
      </div>
      <label htmlFor="hub-code">
        {length}-digit {reset ? "reset" : "verification"} code
      </label>
      <div className="hub-otp">
        <input
          id="hub-code"
          required
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern={`[0-9]{${length}}`}
          value={value}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, length);
            onChange(digits);
            setCaret(digits.length);
          }}
        />
        {Array.from({ length }, (_, i) => (
          <span aria-hidden="true" key={i} data-active={Math.min(caret, length - 1) === i} data-filled={!!value[i]}>
            {value[i] ? <b className="hub-enter">{value[i]}</b> : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
