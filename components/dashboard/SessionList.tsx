'use client';

import type { ReactNode } from "react";

export type DashboardSession = {
  id: string;
  studentId: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: string;
  course?: { id: string; title: string; code: string } | null;
  tutor?: { id: string; name: string | null; email?: string | null } | null;
  student?: { id: string; name: string | null; email?: string | null } | null;
  review?: { id: string; rating: number; comment?: string | null } | null;
  price?: number | string | null;
  isPaid?: boolean | null;
};

const STATUS_COLOR: Record<string, { bg: string; text: string; label: string }> = {
  PENDING: { bg: "bg-yellow-100", text: "text-yellow-800", label: "Pending" },
  CONFIRMED: { bg: "bg-green-100", text: "text-green-800", label: "Confirmed" },
  COMPLETED: { bg: "bg-blue-100", text: "text-blue-800", label: "Completed" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-800", label: "Cancelled" },
};

const formatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default function SessionList({
  sessions,
  context,
  emptyState,
}: {
  sessions: DashboardSession[];
  context: "learning" | "teaching";
  emptyState?: ReactNode;
}) {
  if (sessions.length === 0) {
    return emptyState ? <>{emptyState}</> : null;
  }

  return (
    <div className="space-y-4">
      {sessions.map((session) => {
        const statusStyle = STATUS_COLOR[session.status] ?? STATUS_COLOR.PENDING;
        const start = new Date(session.startTime);
        const end = new Date(session.endTime);
        const partner =
          context === "teaching"
            ? session.student?.name ?? session.student?.email ?? "Student"
            : session.tutor?.name ?? session.tutor?.email ?? "Tutor";

        return (
          <article
            key={session.id}
            className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-400">
                  {session.course?.code ?? "Course"}
                </p>
                <h3 className="text-lg font-semibold text-gray-900">
                  {session.course?.title ?? "Untitled Course"}
                </h3>
                <p className="text-sm text-gray-500">
                  {context === "teaching" ? "Student" : "Tutor"}: {partner}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
              >
                {statusStyle.label}
              </span>
            </div>
            <div className="mt-3 text-sm text-gray-600">
              <p>Starts: {Number.isNaN(start.getTime()) ? "TBD" : formatter.format(start)}</p>
              <p className="text-xs text-gray-400">
                Ends: {Number.isNaN(end.getTime()) ? "TBD" : formatter.format(end)}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
