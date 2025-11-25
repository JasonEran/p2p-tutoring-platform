'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  CalendarDays,
  Users,
  MessageSquare,
  Wallet,
} from "lucide-react";

type MenuSection = {
  label: string;
  items: Array<{
    title: string;
    href: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  }>;
};

const MENU: MenuSection[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "My Inbox", href: "/inbox", icon: MessageSquare },
    ],
  },
  {
    label: "Learning",
    items: [
      { title: "Learning Hub", href: "/dashboard/learning", icon: BookOpen },
      { title: "Find Tutors", href: "/search", icon: CalendarDays },
      { title: "Community Q&A", href: "/forum", icon: Users },
    ],
  },
  {
    label: "Teaching",
    items: [
      { title: "Teaching Console", href: "/dashboard/teaching", icon: GraduationCap },
      { title: "Availability", href: "/dashboard/schedule", icon: CalendarDays },
      { title: "Earnings", href: "/dashboard?view=earnings", icon: Wallet },
    ],
  },
];

export default function DashboardSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-16 hidden h-[calc(100vh-4rem)] w-64 flex-col border-r border-gray-100 bg-white/90 px-4 py-6 md:flex">
      <div className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">
        P2P Tutors
      </div>
      <nav className="mt-6 flex flex-1 flex-col gap-6 overflow-auto">
        {MENU.map((section) => (
          <div key={section.label}>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {section.label}
            </p>
            <div className="mt-2 space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <p className="text-xs text-gray-400">v1.0 - Alpha Network</p>
    </aside>
  );
}
