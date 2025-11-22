import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type AvailabilityInput = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

const normalizeSlot = (slot: AvailabilityInput) => {
  const day =
    typeof slot.dayOfWeek === "number" && slot.dayOfWeek >= 0 && slot.dayOfWeek <= 6
      ? slot.dayOfWeek
      : null;
  const start =
    typeof slot.startTime === "string" && slot.startTime.trim().length >= 4
      ? slot.startTime.trim()
      : null;
  const end =
    typeof slot.endTime === "string" && slot.endTime.trim().length >= 4
      ? slot.endTime.trim()
      : null;

  return day !== null && start && end
    ? { dayOfWeek: day, startTime: start, endTime: end }
    : null;
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetTutorId = searchParams.get("tutorId");

    let userId: string | null = targetTutorId;

    if (!userId) {
      const session = await getServerSession(authOptions);
      const role = session?.user?.role;
      if (!session?.user?.id || role !== "TUTOR") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      userId = session.user.id;
    }

    const availability = await prisma.availability.findMany({
      where: { userId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });

    return NextResponse.json(availability);
  } catch (error) {
    console.error("Failed to load availability", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const role = session?.user?.role;

    if (!userId || role !== "TUTOR") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = (await request.json().catch(() => null)) as
      | AvailabilityInput[]
      | null;

    if (!Array.isArray(payload)) {
      return NextResponse.json(
        { error: "Invalid payload. Expected an array." },
        { status: 400 },
      );
    }

    const normalized = payload
      .map(normalizeSlot)
      .filter((slot): slot is NonNullable<ReturnType<typeof normalizeSlot>> => Boolean(slot));

    await prisma.$transaction(async (tx) => {
      await tx.availability.deleteMany({
        where: { userId },
      });

      if (normalized.length > 0) {
        await tx.availability.createMany({
          data: normalized.map((slot) => ({
            userId,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
          })),
        });
      }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to save availability", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
