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
      return NextResponse.json({ error: "Tutor id is required." }, { status: 400 });
    }

    const tutor = await prisma.user.findUnique({
      where: {
        id,
        role: "TUTOR",
      },
      select: {
        id: true,
        name: true,
        bio: true,
        hourlyRate: true,
        avatarUrl: true,
        isVerified: true,
        university: {
          select: {
            id: true,
            name: true,
          },
        },
        teachableCourses: {
          select: {
            id: true,
            title: true,
            code: true,
          },
        },
        reviewsReceived: {
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            student: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!tutor) {
      return NextResponse.json({ error: "Tutor not found." }, { status: 404 });
    }

    return NextResponse.json(tutor, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch public tutor profile", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
