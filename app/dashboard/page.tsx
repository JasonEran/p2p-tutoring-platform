'use client';

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Session = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  course?: {
    id: string;
    title: string;
    code: string;
  } | null;
  tutor?: {
    id: string;
    name: string | null;
  } | null;
};

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  PENDING: {
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    label: "Pending",
  },
  CONFIRMED: {
    bg: "bg-green-100",
    text: "text-green-800",
    label: "Confirmed",
  },
  COMPLETED: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    label: "Completed",
  },
  CANCELLED: {
    bg: "bg-red-100",
    text: "text-red-800",
    label: "Cancelled",
  },
};

export default function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const response = await fetch("/api/my/sessions");
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data?.error ?? "Failed to load sessions.");
        }

        const data = (await response.json()) as Session[];
        setSessions(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, []);

  const formatter = useMemo(() => {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }, []);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }
    return formatter.format(date);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
          Loading your sessions...
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {error}
        </div>
      );
    }

    if (sessions.length === 0) {
      return (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-lg font-medium text-gray-700">
            You have no upcoming sessions.
          </p>
          <Link
            href="/admin/search"
            className="rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white shadow hover:bg-[#111827]"
          >
            Book a Session
          </Link>
        </div>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sessions.map((session) => {
          const statusStyles =
            STATUS_STYLES[session.status] ?? STATUS_STYLES.PENDING;
          const startLabel = formatDate(session.startTime);
          const endLabel = formatDate(session.endTime);
          const courseTitle = session.course?.title ?? "Untitled Course";
          const tutorName = session.tutor?.name ?? "Assigned Tutor";

          return (
            <article
              key={session.id}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-400">
                    {session.course?.code ?? "Course"}
                  </p>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {courseTitle}
                  </h3>
                  <p className="text-sm text-gray-500">with {tutorName}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles.bg} ${statusStyles.text}`}
                >
                  {statusStyles.label}
                </span>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                <p>Starts: {startLabel}</p>
                <p className="text-xs text-gray-400">Ends: {endLabel}</p>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-10 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold">My Dashboard</h1>
          <Link
            href="/search"
            className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#111827]"
          >
            Find a Tutor
          </Link>
        </div>
        <p className="text-sm text-gray-500">Upcoming Sessions</p>
        {renderContent()}
      </div>
    </div>
  );
}
