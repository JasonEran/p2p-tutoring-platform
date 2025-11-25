'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const loadUnread = async () => {
      try {
        const response = await fetch("/api/conversations");
        if (!response.ok) return;
        const data = await response.json().catch(() => null);
        if (Array.isArray(data)) {
          const count = data.reduce((total, convo) => {
            const unread =
              typeof convo?.unreadCount === "number"
                ? convo.unreadCount
                : typeof convo?.unreadMessages === "number"
                  ? convo.unreadMessages
                  : 0;
            return total + unread;
          }, 0);
          setUnreadCount(count);
        }
      } catch (error) {
        console.warn("Failed to load unread conversations", error);
      }
    };

    loadUnread();
  }, []);

  const name = session?.user?.name ?? "there";
  const cards = [
    {
      title: "Go to Learning",
      description: "See your upcoming bookings and reviews.",
      href: "/dashboard/learning",
      accent: "bg-blue-100 text-blue-900",
    },
    {
      title: "Go to Teaching",
      description: "Manage classes, requests, and impact.",
      href: "/dashboard/teaching",
      accent: "bg-purple-100 text-purple-900",
    },
    {
      title: "Messages",
      description: unreadCount > 0 ? `${unreadCount} unread conversations` : "Catch up with tutors & students",
      href: "/inbox",
      accent: "bg-slate-900 text-white",
    },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-white p-8 shadow-sm">
        <p className="text-sm text-gray-500">Welcome back</p>
        <h1 className="text-3xl font-semibold text-gray-900">
          {status === "loading" ? "Loading..." : `Hi, ${name}`}
        </h1>
        <p className="mt-3 text-sm text-gray-500">
          Choose what you&apos;d like to work on today.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className={`relative rounded-3xl p-6 transition hover:-translate-y-0.5 hover:shadow-lg ${card.accent}`}
          >
            <h2 className="text-xl font-semibold">{card.title}</h2>
            <p className="mt-2 text-sm opacity-80">{card.description}</p>
            {card.title === "Messages" && unreadCount > 0 ? (
              <span className="absolute right-6 top-6 inline-flex h-3 w-3 rounded-full bg-red-500" />
            ) : null}
          </Link>
        ))}
      </section>
    </div>
  );
}
