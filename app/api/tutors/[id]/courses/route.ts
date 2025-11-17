import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Tutor id is required." },
        { status: 400 },
      );
    }

    const tutor = await prisma.user.findUnique({
      where: { id },
      include: { teachableCourses: true },
    });

    if (!tutor) {
      return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    }

    return NextResponse.json(tutor.teachableCourses, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch tutor courses", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Tutor id is required." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);
    const courseIds: unknown = body?.courseIds;

    if (!Array.isArray(courseIds)) {
      return NextResponse.json(
        { error: "courseIds must be an array of strings." },
        { status: 400 },
      );
    }

    const sanitized = Array.from(
      new Set(
        courseIds
          .filter((value): value is string => typeof value === "string")
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    );

    const updatedTutor = await prisma.user.update({
      where: { id },
      data: {
        teachableCourses: {
          set: sanitized.map((courseId) => ({ id: courseId })),
        },
      },
      include: { teachableCourses: true },
    });

    return NextResponse.json(updatedTutor, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    }

    console.error("Failed to update tutor courses", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
