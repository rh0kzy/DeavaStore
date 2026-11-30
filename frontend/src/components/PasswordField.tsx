"use client";
import { useState } from "react";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
};

export default function PasswordField({ id, value, onChange, autoComplete, minLength }: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-field">
      <label htmlFor={id}>Password</label>
      <div className="password-wrap">
        <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete}
          required minLength={minLength} value={value} onChange={e => onChange(e.target.value)} />
        <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
          onClick={() => setShow(v => !v)}>{show ? "Hide" : "Show"}</button>
      </div>
    </div>
  );
}
