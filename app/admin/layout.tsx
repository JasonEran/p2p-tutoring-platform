'use client';

import { ReactNode } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";

const navLinkBase =
  "rounded px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex min-h-screen">
        <aside className="flex w-60 flex-col gap-4 border-r border-gray-200 bg-white px-4 py-6 shadow-sm">
          <h1 className="text-lg font-semibold text-gray-900">Admin Panel</h1>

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
          </nav>

          <div className="mt-auto">
            <button
              className="w-full rounded bg-red-500 px-3 py-2 text-sm font-medium text-white hover:bg-red-400 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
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
