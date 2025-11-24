'use client';

import Link from "next/link";
import { useSession } from "next-auth/react";

import { Skeleton } from "@/components/ui/skeleton";

export default function SmartNavbar() {
  const { data: session, status } = useSession();
  const userName = session?.user?.name ?? "Dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-white/20 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 text-white">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          P2P Tutors
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-slate-200">
          {status === "loading" ? (
            <>
              <Skeleton className="h-8 w-24 rounded-full bg-white/10" />
              <Skeleton className="h-8 w-20 rounded-full bg-white/10" />
              <Skeleton className="h-9 w-32 rounded-full bg-white/10" />
            </>
          ) : session?.user?.id ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
              >
                Go to Dashboard
              </Link>
              <div className="flex items-center gap-2 rounded-full border border-white/20 px-3 py-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-semibold">
                  {userName
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <span className="text-sm">{userName}</span>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/search"
                className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40"
              >
                Browse Tutors
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40"
              >
                Sign In
              </Link>
              <a
                href="#waitlist-form"
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
              >
                Get Early Access
              </a>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
