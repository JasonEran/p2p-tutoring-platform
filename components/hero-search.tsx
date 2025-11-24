'use client';

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Props = {
  demoQueries: string[];
};

export default function HeroSearch({ demoQueries }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);

  const runSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitting(true);
    runSearch(query);
    setTimeout(() => setSubmitting(false), 300);
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="mt-6 flex flex-col gap-4 rounded-3xl bg-white/90 p-4 shadow-2xl ring-1 ring-white/40 md:flex-row"
      >
        <input
          type="text"
          aria-label="Search courses or topics"
          placeholder="Linear Algebra, MIT 6.006, Machine Learning..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="flex-1 rounded-2xl border border-transparent bg-slate-50 px-5 py-4 text-lg text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-2xl bg-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-xl transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {isSubmitting ? "Searching..." : "Search Tutors"}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {demoQueries.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => runSearch(item)}
            className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-white transition hover:border-white/60 hover:bg-white/20"
          >
            Try: {item}
          </button>
        ))}
      </div>
    </div>
  );
}
