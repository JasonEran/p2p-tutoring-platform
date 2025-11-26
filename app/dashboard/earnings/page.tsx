'use client';

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { DashboardSession } from "@/components/dashboard/SessionList";
import SessionList from "@/components/dashboard/SessionList";

type AuthState = {
  id: string;
  role: string | null;
};

const currency = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export default function EarningsDashboardPage() {
  const [auth, setAuth] = useState<AuthState>({ id: "", role: null });
  const [authLoading, setAuthLoading] = useState(true);
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAuth({ id: "", role: null });
          return;
        }
        const data = await response.json().catch(() => null);
        const id = typeof data?.user?.id === "string" ? data.user.id : "";
        const role =
          typeof data?.user?.role === "string" ? (data.user.role as string) : null;
        setAuth({ id, role });
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuth();
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/my/sessions");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "Failed to load sessions.");
      }
      const data = (await response.json()) as DashboardSession[];
      setSessions(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const teachingSessions = useMemo(
    () => sessions.filter((session) => session.tutorId === auth.id),
    [sessions, auth.id],
  );

  const completedPaid = useMemo(
    () =>
      teachingSessions.filter(
        (session) => session.status === "COMPLETED" && session.isPaid,
      ),
    [teachingSessions],
  );

  const awaitingPayout = useMemo(
    () =>
      teachingSessions.filter(
        (session) =>
          session.status === "COMPLETED" &&
          (session.isPaid === false || session.isPaid === null || session.isPaid === undefined),
      ),
    [teachingSessions],
  );

  const parsePrice = (value: DashboardSession["price"]) => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const grossEarnings = completedPaid.reduce(
    (total, session) => total + parsePrice(session.price),
    0,
  );

  const pendingEarnings = awaitingPayout.reduce(
    (total, session) => total + parsePrice(session.price),
    0,
  );

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Loading your earnings dashboard...
      </div>
    );
  }

  if (auth.role !== "TUTOR") {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center text-amber-900">
        <h2 className="text-2xl font-semibold">Teaching unlocks payouts</h2>
        <p className="mt-3 text-sm">
          Only verified tutors accrue earnings. Switch to the teaching console to apply and start
          sharing your expertise.
        </p>
        <Link
          href="/dashboard/teaching"
          className="mt-5 inline-flex rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-amber-700"
        >
          Go to Teaching Console
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">Lifetime Earnings</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">
            {currency.format(grossEarnings)}
          </p>
          <p className="text-xs text-gray-500">
            Paid out across {completedPaid.length} completed sessions
          </p>
        </article>
        <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">Pending Payout</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">
            {currency.format(pendingEarnings)}
          </p>
          <p className="text-xs text-gray-500">
            {awaitingPayout.length} sessions waiting for student review
          </p>
        </article>
        <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">Next Payout Window</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900">Friday · 5pm</p>
          <p className="text-xs text-gray-500">Stripe Connect · automatic transfer</p>
        </article>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Deposits & Activity</h2>
            <p className="text-sm text-gray-500">
              Track every tutoring session that has already been paid out.
            </p>
          </div>
          <Link
            href="/dashboard/teaching"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-gray-900"
          >
            View Teaching Schedule
          </Link>
        </div>
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading earnings...</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <SessionList
            context="teaching"
            sessions={completedPaid}
            emptyState={
              <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                Complete your first session to unlock earnings.
              </div>
            }
          />
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Awaiting Payout</h2>
            <p className="text-sm text-gray-500">
              These sessions will be paid out once the learner confirms completion.
            </p>
          </div>
          <Link
            href="/forum"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-gray-900"
          >
            Message Students
          </Link>
        </div>
        <SessionList
          context="teaching"
          sessions={awaitingPayout}
          emptyState={
            <p className="mt-4 text-sm text-gray-500">
              No pending payouts. Great job closing the loop!
            </p>
          }
        />
      </section>
    </div>
  );
}
