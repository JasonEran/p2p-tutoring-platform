'use client';

import { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

import { Skeleton } from "@/components/ui/skeleton";

const NAV_LINKS = [
  { label: "Browse Tutors", href: "/search" },
  { label: "Join Waitlist", href: "/#waitlist-form" },
];

export default function SmartNavbar() {
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = session?.user;
  const role = user?.role;
  const isTutor = role === "TUTOR";
  const dashboardHref = isTutor ? "/dashboard?tab=teaching" : "/dashboard?tab=learning";
  const dashboardLabel = isTutor ? "Tutor Console" : "My Learning";

  const renderActions = () => {
    if (status === "loading") {
      return (
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-full bg-white/10" />
          <Skeleton className="h-9 w-40 rounded-full bg-white/10" />
        </div>
      );
    }

    if (!user?.id) {
      return (
        <div className="flex items-center gap-3 text-sm font-semibold">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:border-white/60"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:border-white/60"
          >
            Sign In
          </Link>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-3 text-sm font-semibold text-white">
        {role === "ADMIN" ? (
          <Link
            href="/admin"
            className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:border-white/60"
          >
            Admin Console
          </Link>
        ) : null}
        <Link
          href={dashboardHref}
          className="rounded-full bg-white px-4 py-2 text-slate-900 shadow-lg transition hover:bg-slate-100"
        >
          {dashboardLabel}
        </Link>
        <div className="flex items-center gap-2 rounded-full border border-white/30 px-3 py-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-semibold">
            {user.name?.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "ME"}
          </span>
          <span className="hidden text-sm md:inline">{user.name ?? "Member"}</span>
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="rounded-full border border-white/20 px-4 py-2 text-white transition hover:border-white/60"
        >
          Sign Out
        </button>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 text-white">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          P2P Tutors
        </Link>
        <div className="hidden md:flex">{renderActions()}</div>
        <button
          type="button"
          className="flex items-center justify-center rounded-full border border-white/20 p-2 text-white md:hidden"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          <span className="text-lg">{menuOpen ? "×" : "≡"}</span>
        </button>
      </div>
      {menuOpen ? (
        <div className="border-t border-white/10 bg-slate-950 px-6 py-4 text-sm font-semibold text-white md:hidden">
          {status === "loading" ? (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full rounded-lg bg-white/10" />
              <Skeleton className="h-9 w-full rounded-lg bg-white/10" />
            </div>
          ) : !user?.id ? (
            <div className="space-y-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block rounded-lg border border-white/20 px-4 py-2 text-center hover:border-white/60"
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/login"
                className="block rounded-lg border border-white/20 px-4 py-2 text-center hover:border-white/60"
                onClick={() => setMenuOpen(false)}
              >
                Sign In
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                href={dashboardHref}
                className="block rounded-lg bg-white px-4 py-2 text-center text-slate-900 shadow hover:bg-slate-100"
                onClick={() => setMenuOpen(false)}
              >
                {dashboardLabel}
              </Link>
              <div className="rounded-lg border border-white/20 px-4 py-3 text-center text-white/80">
                {user.name ?? "Member"}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                className="block w-full rounded-lg border border-white/20 px-4 py-2 text-center text-white transition hover:border-white/60"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}
