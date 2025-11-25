import type { ReactNode } from "react";

import DashboardSidebar from "@/components/dashboard/DashboardSidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <DashboardSidebar />
      <main className="md:pl-64">
        <div className="px-4 py-6 sm:px-6 lg:px-10">{children}</div>
      </main>
    </div>
  );
}
