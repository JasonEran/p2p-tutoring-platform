import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const sessions = await prisma.session.findMany({
      include: {
        student: true,
        tutor: true,
        course: true,
      },
      orderBy: {
        startTime: "desc",
      },
    });

    return NextResponse.json(sessions, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch sessions", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const tutorId =
      typeof body?.tutorId === "string" ? body.tutorId.trim() : "";
    const courseId =
      typeof body?.courseId === "string" ? body.courseId.trim() : "";
    const startTimeRaw =
      typeof body?.startTime === "string" ? body.startTime.trim() : "";
    const endTimeRaw =
      typeof body?.endTime === "string" ? body.endTime.trim() : "";

    if (!studentId || !tutorId || !courseId || !startTimeRaw || !endTimeRaw) {
      return NextResponse.json(
        {
          error:
            "studentId, tutorId, courseId, startTime, and endTime are required.",
        },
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

    const session = await prisma.session.create({
      data: {
        studentId,
        tutorId,
        courseId,
        startTime,
        endTime,
      },
      include: {
        student: true,
        tutor: true,
        course: true,
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    console.error("Failed to create session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
