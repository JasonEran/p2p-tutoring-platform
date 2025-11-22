import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { sendSessionStatusEmail } from "@/lib/mail";

type SessionUser = {
  id?: string;
  role?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await prisma.session.findMany({
      where: {
        OR: [{ studentId: userId }, { tutorId: userId }],
      },
      include: {
        course: true,
        tutor: true,
        student: true,
        review: true,
      },
      orderBy: {
        startTime: "asc",
      },
    });

    return NextResponse.json(sessions, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch student sessions", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const studentId = sessionUser?.id;

    if (!studentId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);

    const tutorId =
      typeof body?.tutorId === "string" ? body.tutorId.trim() : "";
    const courseId =
      typeof body?.courseId === "string" ? body.courseId.trim() : "";
    const startTimeRaw =
      typeof body?.startTime === "string" ? body.startTime.trim() : "";
    const endTimeRaw =
      typeof body?.endTime === "string" ? body.endTime.trim() : "";

    if (!tutorId || !courseId || !startTimeRaw || !endTimeRaw) {
      return NextResponse.json(
        { error: "tutorId, courseId, startTime, and endTime are required." },
        { status: 400 },
      );
    }

    const startTime = new Date(startTimeRaw);
    const endTime = new Date(endTimeRaw);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      return NextResponse.json(
        { error: "startTime and endTime must be valid ISO date strings." },
        { status: 400 },
      );
    }

    if (endTime <= startTime) {
      return NextResponse.json(
        { error: "endTime must be later than startTime." },
        { status: 400 },
      );
    }

    const newSession = await prisma.session.create({
      data: {
        studentId,
        tutorId,
        courseId,
        startTime,
        endTime,
      },
      include: {
        course: true,
        tutor: true,
        student: true,
        review: true,
      },
    });

    if (newSession.tutor?.email) {
      sendSessionStatusEmail(
        newSession.tutor.email,
        "New Request",
        newSession.course?.title ?? "Tutoring Session",
      );
    }

    return NextResponse.json(newSession, { status: 201 });
  } catch (error) {
    console.error("Failed to create student session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
