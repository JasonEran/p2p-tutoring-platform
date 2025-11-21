import OpenAI from "openai";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

const MAX_QUERY_CHARS = 2000;
const MIN_SIMILARITY = 0.3;
const RESULT_LIMIT = 5;

type SearchRequest = {
  query?: string;
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY environment variable." },
        { status: 500 },
      );
    }

    const body = (await request.json().catch(() => null)) as SearchRequest | null;
    const query =
      typeof body?.query === "string" ? body.query.trim() : "";

    if (!query) {
      return NextResponse.json(
        { error: "query is required." },
        { status: 400 },
      );
    }

    const sanitized = query
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_QUERY_CHARS);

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
        { error: "Failed to generate embedding for query." },
        { status: 500 },
      );
    }

    const vectorLiteral = `[${embedding.join(",")}]`;

    const scored = await prisma.$queryRaw<
      Array<{
        id: string;
        similarity: number;
      }>
    >`
      SELECT *
      FROM (
        SELECT
          "id",
          1 - ("embedding" <=> ${vectorLiteral}::vector) AS "similarity"
        FROM "Course"
        WHERE "embedding" IS NOT NULL
      ) AS scored
      WHERE "similarity" > ${MIN_SIMILARITY}
      ORDER BY "similarity" DESC
      LIMIT ${RESULT_LIMIT}
    `;

    if (!scored.length) {
      return NextResponse.json({ results: [] });
    }

    const ids = scored.map((course) => course.id);
    const similarityMap = new Map(scored.map((c) => [c.id, c.similarity]));

    const courses = await prisma.course.findMany({
      where: { id: { in: ids } },
      include: {
        tutors: {
          where: { role: "TUTOR" },
          select: {
            id: true,
            name: true,
            email: true,
            isVerified: true,
          },
        },
      },
    });

    const courseMap = new Map(courses.map((course) => [course.id, course]));

    const hydrated = scored
      .map((item) => {
        const course = courseMap.get(item.id);
        if (!course) {
          return null;
        }

        return {
          id: course.id,
          code: course.code,
          title: course.title,
          syllabusText: course.syllabusText,
          similarity: similarityMap.get(course.id) ?? 0,
          tutors: course.tutors,
        };
      })
      .filter(Boolean);

    return NextResponse.json({ results: hydrated });
  } catch (error) {
    console.error("Failed to execute semantic search", error);
    return NextResponse.json(
      { error: "Failed to execute semantic search." },
      { status: 500 },
    );
  }
}
