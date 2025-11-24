'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { signOut } from "next-auth/react";

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [dashboardHref, setDashboardHref] = useState("/dashboard");

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setIsAuthenticated(false);
          setUserRole(null);
          setDashboardHref("/dashboard");
          return;
        }
        const data = await response.json().catch(() => null);
        const authed = Boolean(data?.user?.id);
        const role =
          typeof data?.user?.role === "string" ? (data.user.role as string) : null;
        setIsAuthenticated(authed);
        setUserRole(role);
        setDashboardHref(
          role === "TUTOR"
            ? "/tutor"
            : role === "ADMIN"
              ? "/admin"
              : "/dashboard",
        );
      } catch (error) {
        console.error("Failed to load session", error);
        setIsAuthenticated(false);
        setUserRole(null);
        setDashboardHref("/dashboard");
      }
    };

    fetchSession();
  }, []);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push("/search");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-[#f9f9ff] to-[#f1f5f9] text-gray-900">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            P2P Tutors
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-gray-600">
            {isAuthenticated ? (
              <>
                <Link
                  href="/forum"
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-gray-300 hover:text-gray-900"
                >
                  Community Q&A
                </Link>
                <Link
                  href={dashboardHref}
                  className="rounded-full bg-gray-900 px-4 py-2 text-white transition hover:bg-gray-700"
                >
                  {userRole === "ADMIN"
                    ? "Go to Admin Console"
                    : userRole === "TUTOR"
                      ? "Go to Tutor Console"
                      : "Go to Dashboard"}
                </Link>
                <Link
                  href="/settings"
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-gray-300 hover:text-gray-900"
                >
                  Settings
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-gray-300 hover:text-gray-900"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-transparent px-4 py-2 text-gray-600 transition hover:text-gray-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/forum"
                  className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-gray-300 hover:text-gray-900"
                >
                  Community Q&A
                </Link>
                <Link
                  href="/login"
                  className="rounded-full border border-gray-200 px-4 py-2 text-gray-600 transition hover:border-gray-300 hover:text-gray-900"
                >
                  For Tutors
                </Link>
                <Link
                  href="/register"
                  className="rounded-full bg-gray-900 px-4 py-2 text-white transition hover:bg-gray-700"
                >
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-6 py-16 sm:py-20">
        <section className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-4 py-1 text-sm font-semibold text-purple-700">
            AI-Matched · Verified Students · 100% Peer Tutoring
          </div>
          <h1 className="mt-6 text-4xl font-semibold leading-tight text-gray-900 sm:text-5xl md:text-6xl">
            Master Your Courses with Peer Tutors
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600">
            Get matched with top students who already aced your exact course.
            AI-powered search, verified profiles, and seamless scheduling built
            for modern learners.
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-10 flex max-w-3xl items-center gap-3 rounded-3xl border border-gray-200 bg-white p-4 shadow-xl shadow-purple-100 focus-within:ring-2 focus-within:ring-purple-200"
          >
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="E.g. Need help with Econ midterm essays..."
              className="flex-1 border-none bg-transparent text-base text-gray-900 placeholder:text-gray-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-gray-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
            >
              Explore Tutors
            </button>
          </form>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="text-3xl">{feature.icon}</div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm text-gray-500">{feature.description}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="border-t border-gray-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-sm text-gray-500 sm:flex-row">
          <p>© {new Date().getFullYear()} P2P Tutors. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-gray-900">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gray-900">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-gray-900">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  {
    title: "AI Matching",
    description: "Find the perfect tutor based on your syllabus and concepts.",
    icon: "🎯",
  },
  {
    title: "Verified Peers",
    description:
      "Tutors from your university who already aced the exact same course.",
    icon: "🏫",
  },
  {
    title: "Easy Booking",
    description:
      "Seamless scheduling, reminders, and progress tracking built-in.",
    icon: "📅",
  },
];
