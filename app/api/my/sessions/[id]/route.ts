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

type Params = {
  params: Promise<{
    id: string;
  }>;
};

const TUTOR_ALLOWED_STATUSES = new Set(["CONFIRMED", "CANCELLED"]);

export async function GET(request: Request, { params }: Params) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    const sessionUser = sessionAuth?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Session id is required" }, { status: 400 });
    }

    const session = await prisma.session.findUnique({
      where: { id },
      include: {
        course: true,
        tutor: true,
        student: true,
        review: true,
      },
    });

    if (!session || (session.studentId !== userId && session.tutorId !== userId)) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    return NextResponse.json(session, { status: 200 });
  } catch (error) {
    console.error("Failed to load session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    const sessionUser = sessionAuth?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Session id is required" }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const status =
      typeof body?.status === "string" ? body.status.trim().toUpperCase() : "";

    if (!status) {
      return NextResponse.json({ error: "status is required" }, { status: 400 });
    }

    const existingSession = await prisma.session.findUnique({
      where: { id },
      include: {
        course: true,
        tutor: true,
        student: true,
      },
    });

    if (!existingSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const isStudent = existingSession.studentId === userId;
    const isTutor = existingSession.tutorId === userId;

    if (!isStudent && !isTutor) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (isStudent && status !== "CANCELLED") {
      return NextResponse.json(
        { error: "Students may only cancel their sessions." },
        { status: 403 },
      );
    }

    if (isTutor && !TUTOR_ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Tutors may only confirm or cancel sessions." },
        { status: 400 },
      );
    }

    const updatedSession = await prisma.session.update({
      where: { id },
      data: {
        status,
      },
      include: {
        course: true,
        tutor: true,
        student: true,
      },
    });

    if (isTutor && updatedSession.student?.email) {
      sendSessionStatusEmail(
        updatedSession.student.email,
        status === "CONFIRMED" ? "Session Confirmed" : "Session Update",
        updatedSession.course?.title ?? "Tutoring Session",
      );
    }

    return NextResponse.json(updatedSession, { status: 200 });
  } catch (error) {
    console.error("Failed to update session status", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
