import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type AdminSessionUser = {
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

export async function PATCH(request: Request, { params }: Params) {
  try {
    const authSession = await getServerSession(authOptions);
    const currentUser = authSession?.user as AdminSessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { error: "User id is required." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);
    const isVerified =
      typeof body?.isVerified === "boolean" ? body.isVerified : null;

    if (isVerified === null) {
      return NextResponse.json(
        { error: "isVerified flag is required." },
        { status: 400 },
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        isVerified,
      },
      select: {
        id: true,
        name: true,
        isVerified: true,
        transcriptUrl: true,
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    console.error("Failed to update verification status", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
