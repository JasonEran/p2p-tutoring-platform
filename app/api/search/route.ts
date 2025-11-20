import OpenAI from "openai";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

const MAX_QUERY_CHARS = 2000;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 20;

type SearchRequest = {
  query?: string;
  limit?: number;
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

    const limitInput =
      typeof body?.limit === "number" ? Math.floor(body.limit) : DEFAULT_LIMIT;
    const limit = Math.min(Math.max(limitInput, 1), MAX_LIMIT);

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

    const results = await prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        code: string;
        syllabusText: string | null;
        distance: number;
      }>
    >`
      SELECT
        "id",
        "title",
        "code",
        "syllabusText",
        ("embedding" <=> ${vectorLiteral}::vector) AS "distance"
      FROM "Course"
      WHERE "embedding" IS NOT NULL
      ORDER BY "distance" ASC
      LIMIT ${limit}
    `;

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Failed to execute semantic search", error);
    return NextResponse.json(
      { error: "Failed to execute semantic search." },
      { status: 500 },
    );
  }
}
