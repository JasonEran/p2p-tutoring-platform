import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const questionId = id?.trim();
    if (!questionId) {
      return NextResponse.json(
        { error: "Question id is required." },
        { status: 400 },
      );
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: {
        student: true,
        course: true,
        answers: {
          orderBy: { createdAt: "asc" },
          include: {
            author: true,
          },
        },
      },
    });

    if (!question) {
      return NextResponse.json(
        { error: "Question not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(question, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch forum question", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
