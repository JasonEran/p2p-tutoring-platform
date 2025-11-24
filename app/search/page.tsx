import { Suspense } from "react";

import SearchClient from "./search-client";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-b from-white to-[#f7f8fb] px-6 py-16 text-gray-900">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-gray-200" />
            <div className="h-72 animate-pulse rounded-3xl bg-white shadow-lg" />
          </div>
        </div>
      }
    >
      <SearchClient />
    </Suspense>
  );
}
