'use client';

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Props = {
  recommendedCodes: string[];
};

export default function SearchHero({ recommendedCodes }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const runSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    runSearch(query);
    setTimeout(() => setSubmitting(false), 400);
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="mt-6 flex flex-col gap-4 rounded-3xl bg-white/95 p-4 shadow-2xl ring-1 ring-white/40 md:flex-row"
      >
        <input
          type="text"
          placeholder="Don't just search keywords. Search your syllabus."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="flex-1 rounded-2xl border border-transparent bg-slate-50 px-5 py-4 text-lg text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-2xl bg-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-xl transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {submitting ? "Searching..." : "Search Tutors"}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        {recommendedCodes.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => runSearch(code)}
            className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-white transition duration-200 hover:border-white hover:bg-white/70 hover:text-slate-900"
          >
            Try: {code}
          </button>
        ))}
      </div>
    </div>
  );
}
