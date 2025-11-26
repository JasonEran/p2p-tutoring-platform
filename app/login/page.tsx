'use client';

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setIsSubmitting(false);

    if (result?.error) {
      setError(result.error || "Invalid credentials");
      return;
    }

    if (result?.ok) {
      try {
        const sessionRes = await fetch("/api/auth/session");
        let target = "/dashboard";
        if (sessionRes.ok) {
          const sessionData = await sessionRes.json().catch(() => null);
          const role =
            typeof sessionData?.user?.role === "string"
              ? (sessionData.user.role as string)
              : null;
          target =
            role === "ADMIN"
              ? "/admin"
              : role === "TUTOR"
                ? "/dashboard/teaching"
                : "/dashboard/learning";
        }
        router.push(target);
        router.refresh();
      } catch (error) {
        console.error("Failed to resolve session after login", error);
        router.push("/dashboard");
        router.refresh();
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-xl">
        <h1 className="mb-2 text-center text-3xl font-semibold text-[var(--color-primary)]">
          Welcome Back
        </h1>
        <p className="mb-8 text-center text-sm text-[var(--color-muted)]">
          Use your P2P Tutors credentials to access your console.
        </p>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label
              className="text-sm font-medium text-[var(--color-text)]"
              htmlFor="email"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)] shadow-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              placeholder="you@university.edu"
            />
          </div>
          <div className="space-y-2">
            <label
              className="text-sm font-medium text-[var(--color-text)]"
              htmlFor="password"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)] shadow-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#111827] disabled:cursor-not-allowed"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Signing In..." : "Continue"}
          </button>
          {error ? (
            <p className="text-sm font-medium text-red-600">{error}</p>
          ) : null}
        </form>
      </div>
    </div>
  );
}
