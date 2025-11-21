'use client';

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

const navLink =
  "rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-text)] transition hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-primary)]";

export default function TutorLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const verifyRole = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAllowed(false);
          router.replace("/login");
          return;
        }
        const data = await response.json().catch(() => null);
        const role =
          typeof data?.user?.role === "string"
            ? (data.user.role as string)
            : null;
        if (role === "TUTOR") {
          setAllowed(true);
        } else if (role === "ADMIN") {
          router.replace("/admin");
        } else {
          router.replace("/dashboard");
        }
      } finally {
        setChecking(false);
      }
    };

    verifyRole();
  }, [router]);

  if (checking || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] text-[var(--color-text)]">
        <p>Loading tutor console...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      <div className="flex min-h-screen">
        <aside className="flex w-64 flex-col gap-4 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-6 shadow-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
              Tutor
            </p>
            <h1 className="text-xl font-semibold text-[var(--color-primary)]">
              Teaching Console
            </h1>
          </div>

          <nav className="flex flex-col gap-2">
            <Link className={navLink} href="/tutor">
              Dashboard
            </Link>
            <Link className={navLink} href="/search">
              Find Students
            </Link>
            <Link className={navLink} href="/settings">
              Account Settings
            </Link>
          </nav>

          <div className="mt-auto border-t border-[var(--color-border)] pt-4">
            <button
              className="w-full rounded-xl bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30"
              onClick={() => signOut({ callbackUrl: "/login" })}
              type="button"
            >
              Sign Out
            </button>
          </div>
        </aside>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

