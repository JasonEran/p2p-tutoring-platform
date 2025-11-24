import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(request: Request) {
  try {
    const courses = await prisma.course.findMany({
      include: { university: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(courses, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch courses", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as { id?: string | null; role?: string | null } | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const universityId =
      typeof body?.universityId === "string" ? body.universityId.trim() : "";
    const syllabusUrl =
      typeof body?.syllabusUrl === "string" ? body.syllabusUrl.trim() : "";

    if (!code || !title || !universityId) {
      return NextResponse.json(
        { error: "code, title, and universityId are required." },
        { status: 400 },
      );
    }

    const course = await prisma.course.create({
      data: {
        code,
        title,
        universityId,
        ...(syllabusUrl ? { syllabusUrl } : {}),
      },
      include: { university: true },
    });

    return NextResponse.json(course, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Course already exists." },
        { status: 409 },
      );
    }

    console.error("Failed to create course", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
