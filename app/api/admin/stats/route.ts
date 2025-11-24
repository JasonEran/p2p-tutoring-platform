import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

type SessionUser = {
  id?: string | null;
  role?: string | null;
};

const formatRevenue = (value: unknown) => {
  const numericValue =
    typeof value === "number"
      ? value
      : value
        ? Number(value)
        : 0;
  return Number.isFinite(numericValue) ? numericValue : 0;
};

export async function GET() {
  try {
    const authSession = await getServerSession(authOptions);
    const currentUser = authSession?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      totalUsers,
      totalTutors,
      totalSessions,
      completedSessions,
      revenueAggregate,
    ] = await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { role: "TUTOR" } }),
      prisma.session.count(),
      prisma.session.count({ where: { status: "COMPLETED" } }),
      prisma.session.aggregate({
        where: { isPaid: true },
        _sum: { price: true },
      }),
    ]);

    const totalRevenue = formatRevenue(revenueAggregate._sum.price);

    return NextResponse.json(
      {
        totalUsers,
        totalTutors,
        totalSessions,
        completedSessions,
        revenue: totalRevenue,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to load admin stats", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
