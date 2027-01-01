"use client";
import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="stack">
      <label className="field">Password<input type="password" name="password" autoComplete="current-password" required /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}
