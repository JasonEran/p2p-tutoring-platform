'use client';

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type AdminStats = {
  totalUsers: number;
  totalTutors: number;
  totalSessions: number;
  completedSessions: number;
  revenue: number;
};

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const revenueFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const StatCard = ({
  label,
  value,
  icon,
  description,
}: {
  label: string;
  value: string;
  icon: string;
  description: string;
}) => (
  <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-3">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="text-xs uppercase tracking-wide text-gray-400">
          {label}
        </p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
    </div>
    <p className="mt-4 text-3xl font-semibold text-gray-900">{value}</p>
  </div>
);

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/admin/stats");
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "Failed to load platform stats.",
          );
        }
        const data = (await response.json()) as AdminStats;
        setStats(data);
        setError(null);
      } catch (err) {
        setStats(null);
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const cards = useMemo(() => {
    if (!stats) {
      return [];
    }
    return [
      {
        label: "Users",
        value: numberFormatter.format(stats.totalUsers),
        icon: "👥",
        description: "Total registered accounts",
      },
      {
        label: "Tutors",
        value: numberFormatter.format(stats.totalTutors),
        icon: "🎓",
        description: "Active tutor profiles",
      },
      {
        label: "Bookings",
        value: numberFormatter.format(stats.totalSessions),
        icon: "📚",
        description: "All tutoring sessions",
      },
      {
        label: "Revenue",
        value: revenueFormatter.format(stats.revenue ?? 0),
        icon: "💰",
        description: "Paid GMV to date",
      },
    ];
  }, [stats]);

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
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading stats…</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <StatCard
                key={card.label}
                label={card.label}
                value={card.value}
                description={card.description}
                icon={card.icon}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
