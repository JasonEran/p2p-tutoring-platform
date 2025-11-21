'use client';

import Link from "next/link";
import { useEffect, useState } from "react";

type QuickStat = {
  label: string;
  value: string | number;
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<QuickStat[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("/api/sessions");
        if (!response.ok) {
          throw new Error("Failed to load session stats.");
        }
        const sessions = (await response.json()) as Array<{
          status: string;
        }>;
        const total = sessions.length;
        const pending = sessions.filter(
          (session) => session.status === "PENDING",
        ).length;
        const confirmed = sessions.filter(
          (session) => session.status === "CONFIRMED",
        ).length;
        setStats([
          { label: "Total Sessions", value: total },
          { label: "Pending", value: pending },
          { label: "Confirmed", value: confirmed },
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
          Admin Console
        </p>
        <h1 className="text-3xl font-semibold text-[var(--color-primary)]">
          Platform Overview
        </h1>
        <p className="mt-4 text-sm text-[var(--color-text)]">
          Monitor universities, users, and sessions across the platform.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/admin/university"
            className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            Manage Universities
          </Link>
          <Link
            href="/admin/users"
            className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            Audit Users
          </Link>
          <Link
            href="/admin/sessions"
            className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            Review Sessions
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--color-border)] bg-white p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Key Metrics</h2>
        {error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
              >
                <p className="text-xs uppercase tracking-wide text-gray-400">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-gray-900">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

