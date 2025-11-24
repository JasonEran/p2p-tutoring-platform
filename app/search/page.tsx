'use client';

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

type SearchResult = {
  id: string;
  code: string;
  title: string;
  similarity: number;
  syllabusText: string | null;
  tutors: Array<{
    id: string;
    name: string | null;
    email: string;
    isVerified?: boolean;
  }>;
};

export default function StudentSearchPage() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const autoQueryRef = useRef<string | null>(null);

  const performSearch = async (searchValue: string) => {
    const trimmed = searchValue.trim();
    if (!trimmed) {
      setError("Please describe what you need help with.");
      return;
    }
    setHasSearched(true);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "We couldn't run your search. Try again.",
        );
      }

      const data = (await response.json()) as { results?: SearchResult[] };
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    performSearch(query);
  };

  useEffect(() => {
    const initial = searchParams.get("q") ?? "";
    if (initial && initial !== autoQueryRef.current) {
      autoQueryRef.current = initial;
      setQuery(initial);
      performSearch(initial);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-[#f7f8fb] px-6 py-16 text-gray-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        <section className=" text-center">
          <h1 className="text-4xl font-semibold text-gray-900 md:text-5xl">
            Find Your Perfect Tutor
          </h1>
          <p className="mt-4 text-base text-gray-500 md:text-lg">
            Describe the concept, topic, or assignment you are stuck on and let
            our AI surface the best courses and tutors for you.
          </p>
          <form
            onSubmit={handleSearch}
            className="mt-8 flex w-full flex-col gap-4 rounded-3xl bg-white/80 p-4 shadow-xl ring-1 ring-gray-100 md:flex-row md:items-center md:p-6"
          >
            <input
              type="text"
              className="flex-1 rounded-2xl border border-transparent bg-gray-50 px-5 py-4 text-lg text-gray-900 placeholder:text-gray-400 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              placeholder="E.g. I'm struggling with calculus derivatives..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-[var(--color-primary)] px-6 py-4 text-base font-semibold text-white shadow-lg transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </form>
          {error ? (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          ) : null}
        </section>

        <section className="space-y-4">
          {loading ? (
            <div className="space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="h-6 w-1/2 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-gray-100" />
            </div>
          ) : null}

          {!loading && hasSearched && results.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-10 text-center text-gray-500">
              We couldn&apos;t find any courses matching that description.
            </div>
          ) : null}

          <div className="space-y-4">
            {results.map((course) => {
              const similarityPercent = Math.round(
                Math.min(Math.max(course.similarity, 0), 1) * 100,
              );

              const snippet = course.syllabusText
                ? course.syllabusText.slice(0, 140)
                : "No summary available yet.";

              return (
                <article
                  key={course.id}
                  className="rounded-3xl border border-transparent bg-white p-6 shadow-lg ring-1 ring-gray-100"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                        {course.code}
                      </p>
                      <h2 className="text-2xl font-semibold text-gray-900">
                        {course.title}
                      </h2>
                      <p className="mt-2 text-sm text-gray-500">{snippet}</p>
                    </div>
                    <span className="rounded-full bg-purple-100 px-4 py-1 text-sm font-semibold text-purple-700">
                      {similarityPercent}% Match
                    </span>
                  </div>

                  <div className="mt-6 space-y-2">
                    <p className="text-sm font-semibold text-gray-700">
                      Available Tutors
                    </p>
                    {course.tutors && course.tutors.length > 0 ? (
                      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-gray-50">
                        {course.tutors.map((tutor) => (
                          <li
                            key={tutor.id}
                            className="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
                          >
                            <div>
                              <p className="text-base font-medium text-gray-900 flex items-center gap-2">
                                <Link
                                  href={`/tutors/${tutor.id}`}
                                  className="text-gray-900 hover:text-[var(--color-primary)] hover:underline"
                                >
                                  {tutor.name ?? "Unnamed Tutor"}
                                </Link>
                                {tutor.isVerified ? (
                                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
                                    Verified
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-sm text-gray-500">
                                {tutor.email}
                              </p>
                            </div>
                            <Link
                              href={`/book?tutorId=${tutor.id}&courseId=${course.id}`}
                              className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-green-500"
                            >
                              Book Now
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-2xl bg-white px-4 py-3 text-sm text-gray-500">
                        No tutors available yet for this course.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
