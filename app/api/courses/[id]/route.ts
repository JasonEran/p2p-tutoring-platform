import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as { id?: string | null; role?: string | null } | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Course id is required." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);

    const updates: {
      code?: string;
      title?: string;
      syllabusUrl?: string | null;
      syllabusText?: string | null;
    } = {};

    if (typeof body?.code === "string") {
      const code = body.code.trim();
      if (code) updates.code = code;
    }

    if (typeof body?.title === "string") {
      const title = body.title.trim();
      if (title) updates.title = title;
    }

    if (typeof body?.syllabusUrl === "string") {
      const syllabusUrl = body.syllabusUrl.trim();
      updates.syllabusUrl = syllabusUrl || null;
    }

    if (typeof body?.syllabusText === "string") {
      const syllabusText = body.syllabusText.trim();
      updates.syllabusText = syllabusText || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 },
      );
    }

    const course = await prisma.course.update({
      where: { id },
      data: updates,
      include: { university: true },
    });

    return NextResponse.json(course, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    console.error("Failed to update course", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as { id?: string | null; role?: string | null } | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Course id is required." },
        { status: 400 },
      );
    }

    await prisma.course.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Course deleted" }, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    console.error("Failed to delete course", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
