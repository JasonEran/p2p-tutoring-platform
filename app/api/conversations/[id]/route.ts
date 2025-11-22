import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

type SessionUser = {
  id?: string;
  role?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

const participantSelect = {
  id: true,
  name: true,
  avatarUrl: true,
};

type RouteContext = {
  params: Promise<{
    id?: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: routeId } = await context.params;
    const conversationId = routeId ?? "";
    if (!conversationId) {
      return NextResponse.json(
        { error: "conversation id is required." },
        { status: 400 },
      );
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        userA: {
          select: participantSelect,
        },
        userB: {
          select: participantSelect,
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 },
      );
    }

    if (conversation.userAId !== userId && conversation.userBId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: participantSelect,
        },
      },
    });

    return NextResponse.json({
      conversation: {
        id: conversation.id,
        userA: conversation.userA,
        userB: conversation.userB,
      },
      messages,
    });
  } catch (error) {
    console.error("Failed to load conversation", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
