import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

const MAX_CHARS = 8000;

export async function POST(request: Request, { params }: Params) {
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

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY environment variable." },
        { status: 500 },
      );
    }

    const course = await prisma.course.findUnique({
      where: { id },
      select: { syllabusText: true },
    });

    if (!course?.syllabusText) {
      return NextResponse.json(
        { error: "Course must have parsed syllabus text before embedding." },
        { status: 400 },
      );
    }

    const sanitized = course.syllabusText
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_CHARS);

    if (!sanitized) {
      return NextResponse.json(
        { error: "Syllabus text is empty after sanitization." },
        { status: 400 },
      );
    }

    const openai = new OpenAI({
      apiKey,
      baseURL:
        process.env.OPENAI_BASE_URL ??
        "https://generativelanguage.googleapis.com/v1beta/openai",
    });

    const embeddingResponse = await openai.embeddings.create({
      model: "text-embedding-004",
      input: sanitized,
    });

    const embedding = embeddingResponse.data?.[0]?.embedding;

    if (!embedding?.length) {
      return NextResponse.json(
        { error: "Failed to generate embedding from OpenAI." },
        { status: 500 },
      );
    }

    const vectorLiteral = `[${embedding.join(",")}]`;

    await prisma.$executeRaw`
      UPDATE "Course"
      SET embedding = ${vectorLiteral}::vector,
          "embeddingReady" = true
      WHERE id = ${id}
    `;

    return NextResponse.json(
      { message: "Embedding generated successfully." },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to generate embedding", error);
    return NextResponse.json(
      { error: "Failed to generate embedding." },
      { status: 500 },
    );
  }
}
