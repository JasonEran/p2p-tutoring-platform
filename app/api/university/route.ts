import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "University name is required." },
        { status: 400 },
      );
    }

    const university = await prisma.university.create({
      data: { name },
    });

    return NextResponse.json(university, { status: 201 });
  } catch (error) {
    console.error("Failed to create university", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
