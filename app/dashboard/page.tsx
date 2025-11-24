'use client';

import { Suspense } from "react";

import DashboardClient from "./dashboard-client";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--color-background)] px-6 py-10 text-[var(--color-text)]">
          <div className="mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
            Loading your dashboard...
          </div>
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
