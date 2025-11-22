import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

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

const MODEL = process.env.AI_LESSON_PLAN_MODEL ?? "gemini-2.5-pro";

export async function POST(request: Request, { params }: Params) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    const sessionUser = sessionAuth?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: "Session id is required." },
        { status: 400 },
      );
    }

    const session = await prisma.session.findUnique({
      where: { id },
      include: {
        course: true,
      },
    });

    if (!session || session.tutorId !== userId) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const syllabusText = session.course?.syllabusText?.trim();
    if (!syllabusText) {
      return NextResponse.json(
        { error: "No syllabus available for this course." },
        { status: 400 },
      );
    }

    const truncatedSyllabus = syllabusText.slice(0, 5000);
    const apiKey =
      process.env.GEMINI_API_KEY ?? process.env.OPENAI_API_KEY ?? "";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key not configured." },
        { status: 500 },
      );
    }

    const client = new GoogleGenerativeAI(apiKey);

    const promptText = `You are an expert academic tutor. Based on the following syllabus for course "${session.course?.title}", create a structured 1-hour tutoring lesson plan for a student struggling with the core concepts. Include a warm-up, core teaching segments, interactive exercises, and a wrap-up with homework suggestions. Syllabus excerpt:\n\n${truncatedSyllabus}`;

    const model = client.getGenerativeModel({ model: MODEL });
    const response = await model.generateContent(promptText);
    const outputText = response.response?.text() ?? "Unable to generate a plan.";

    return NextResponse.json({ plan: outputText }, { status: 200 });
  } catch (error) {
    console.error("Failed to generate lesson plan", error);
    return NextResponse.json(
      { error: "Failed to generate lesson plan." },
      { status: 500 },
    );
  }
}
