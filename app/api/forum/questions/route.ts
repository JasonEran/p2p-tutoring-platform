import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type SessionUser = {
  id?: string | null;
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseIdParam = searchParams.get("courseId");
    const courseId =
      typeof courseIdParam === "string" ? courseIdParam.trim() : "";

    const questions = await prisma.question.findMany({
      where: courseId
        ? {
            courseId,
          }
        : undefined,
      include: {
        student: true,
        course: true,
        _count: { select: { answers: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(questions, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch forum questions", error);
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
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const content =
      typeof body?.content === "string" ? body.content.trim() : "";
    const courseId =
      typeof body?.courseId === "string" ? body.courseId.trim() : "";

    if (!title || !content || !courseId) {
      return NextResponse.json(
        { error: "title, content, and courseId are required." },
        { status: 400 },
      );
    }

    const newQuestion = await prisma.question.create({
      data: {
        title,
        content,
        courseId,
        studentId,
      },
      include: {
        student: true,
        course: true,
        _count: { select: { answers: true } },
      },
    });

    return NextResponse.json(newQuestion, { status: 201 });
  } catch (error) {
    console.error("Failed to create forum question", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
