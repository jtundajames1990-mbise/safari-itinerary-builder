"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage } from "@/components/ui";
import { loginAction, registerAction } from "@/app/(auth)/actions";
import type { AuthState } from "@/app/(auth)/actions";

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, formAction, pending] = useActionState(
    mode === "login" ? loginAction : registerAction,
    initialState,
  );

  return (
    <div className="w-full max-w-md">
      <p className="eyebrow mb-3">
        {mode === "login" ? "Operator sign in" : "New operator account"}
      </p>
      <h2 className="font-display text-3xl text-charcoal">
        {mode === "login" ? "Welcome back" : "Open your studio"}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {mode === "login"
          ? "Sign in to manage itineraries, proposals and bookings."
          : "Create your company workspace. You can add teammates later."}
      </p>

      <form action={formAction} className="mt-8 space-y-4">
        {mode === "register" ? (
          <div>
            <label className="label" htmlFor="companyName">
              Company name
            </label>
            <input
              className="input"
              id="companyName"
              name="companyName"
              placeholder="e.g. Serengeti Trails Co."
              required
              minLength={2}
            />
          </div>
        ) : null}

        {mode === "register" ? (
          <div>
            <label className="label" htmlFor="name">
              Your name
            </label>
            <input className="input" id="name" name="name" placeholder="Full name" required minLength={2} />
          </div>
        ) : null}

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            className="input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            className="input"
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "login" ? "Your password" : "At least 8 characters"}
            required
            minLength={mode === "register" ? 8 : 1}
          />
        </div>

        <FormMessage error={state.error} />

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : "Create workspace"}
        </button>
      </form>

      <div className="mt-6 text-sm text-muted">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="font-medium text-forest underline-offset-4 hover:underline">
              Create an operator account
            </Link>
          </>
        ) : (
          <>
            Already registered?{" "}
            <Link href="/login" className="font-medium text-forest underline-offset-4 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </div>

      {mode === "login" ? (
        <div className="mt-8 rounded-xl border border-line bg-sand/60 px-4 py-3 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-charcoal">Demo workspace</span> — seeded for local
          evaluation only: <span className="text-charcoal">demo@serengeti-trails.co</span> /{" "}
          <span className="text-charcoal">safari1234</span>
        </div>
      ) : null}
    </div>
  );
}
