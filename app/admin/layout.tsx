'use client';

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

const navLinkBase =
  "rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-text)] transition hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-primary)]";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const verifyRole = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          router.replace("/login");
          return;
        }
        const data = await response.json().catch(() => null);
        const role =
          typeof data?.user?.role === "string"
            ? (data.user.role as string)
            : null;
        if (role === "ADMIN") {
          setAllowed(true);
        } else if (role === "TUTOR") {
          router.replace("/dashboard/teaching");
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
        <p>Loading admin console...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-text)]">
      <div className="flex min-h-screen">
        <aside className="flex w-64 flex-col gap-4 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-6 shadow-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
              Platform
            </p>
            <h1 className="text-xl font-semibold text-[var(--color-primary)]">
              Admin Console
            </h1>
          </div>

          <nav className="flex flex-col gap-2">
            <Link className={navLinkBase} href="/admin">
              Dashboard
            </Link>
            <Link className={navLinkBase} href="/admin/university">
              Universities
            </Link>
            <Link className={navLinkBase} href="/admin/users">
              Users
            </Link>
            <Link className={navLinkBase} href="/admin/courses">
              Courses
            </Link>
            <Link className={navLinkBase} href="/admin/sessions">
              Sessions
            </Link>
            <Link className={navLinkBase} href="/admin/search">
              Semantic Search
            </Link>
            <Link className={navLinkBase} href="/settings">
              Settings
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
