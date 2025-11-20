'use client';

import Link from "next/link";
import { FormEvent, useState } from "react";

type SearchResult = {
  id: string;
  code: string;
  title: string;
  syllabusText: string | null;
  similarity: number;
  tutors: Array<{
    id: string;
    name: string | null;
    email: string;
  }>;
};

export default function SemanticSearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!query.trim()) {
      setError("Please enter a concept or natural language query.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to run semantic search.",
        );
      }

      const data = (await response.json()) as { results?: SearchResult[] };
      setResults(data.results ?? []);
      setHasSearched(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] p-6 text-[var(--color-text)]">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="space-y-3 text-center">
          <h1 className="text-3xl font-semibold">
            AI Semantic Search Simulator
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            Ask questions in natural language and discover the most relevant
            courses powered by Gemini embeddings.
          </p>
        </header>

        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-sm md:flex-row"
        >
          <input
            type="text"
            className="flex-1 rounded-xl border border-[var(--color-border)] bg-white px-4 py-3 text-base text-[var(--color-text)] placeholder:text-gray-400 focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30"
            placeholder="Try searching by concept (e.g., 'market equilibrium')..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            disabled={loading}
            autoFocus
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {error ? (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {!loading && hasSearched && results.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[var(--color-border)] bg-white px-4 py-6 text-center text-sm text-[var(--color-muted)]">
            No relevant courses found.
          </p>
        ) : null}

        <div className="grid gap-4">
          {results.map((course) => {
            const similarityPercent = Math.round(
              Math.min(Math.max(course.similarity, 0), 1) * 100,
            );
            const snippet = course.syllabusText
              ? course.syllabusText.slice(0, 150)
              : "No syllabus summary available.";

            return (
              <article
                key={course.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
                      {course.code}
                    </p>
                    <h2 className="text-lg font-semibold text-[var(--color-text)]">
                      {course.title}
                    </h2>
                  </div>
                  <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                    {similarityPercent}% Match
                  </span>
                </div>
                <p className="mt-3 text-sm text-[var(--color-muted)]">{snippet}</p>
                <div className="mt-4 space-y-2 text-sm">
                  <p className="font-medium text-[var(--color-text)]">
                    Available Tutors
                  </p>
                  {course.tutors?.length ? (
                    <ul className="space-y-2 text-[var(--color-muted)]">
                      {course.tutors.map((tutor) => (
                        <li
                          key={tutor.id}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-medium text-[var(--color-text)]">
                              {tutor.name ?? "Unnamed Tutor"}
                            </p>
                            <p className="text-xs text-gray-400">
                              {tutor.email}
                            </p>
                          </div>
                          <Link
                            href={`/admin/sessions?tutorId=${tutor.id}&courseId=${course.id}`}
                            className="rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-green-500"
                          >
                            Book Session
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-gray-400">
                      No tutors available yet.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
