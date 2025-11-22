import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";
import { sendNewMessageEmail } from "@/lib/mail";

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

const sanitizeInput = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sender = session?.user as SessionUser | undefined;
    const senderId = sender?.id;

    if (!senderId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const receiverId = sanitizeInput(body?.receiverId);
    const content = sanitizeInput(body?.content);

    if (!receiverId || !content) {
      return NextResponse.json(
        { error: "receiverId and content are required." },
        { status: 400 },
      );
    }

    if (receiverId === senderId) {
      return NextResponse.json(
        { error: "You cannot message yourself." },
        { status: 400 },
      );
    }

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, email: true, name: true },
    });

    if (!receiver) {
      return NextResponse.json(
        { error: "Receiver not found." },
        { status: 404 },
      );
    }

    const conversationMessage = await prisma.$transaction(async (tx) => {
      let conversation = await tx.conversation.findFirst({
        where: {
          OR: [
            { userAId: senderId, userBId: receiverId },
            { userAId: receiverId, userBId: senderId },
          ],
        },
      });

      if (!conversation) {
        conversation = await tx.conversation.create({
          data: {
            userAId: senderId,
            userBId: receiverId,
          },
        });
      }

      const message = await tx.message.create({
        data: {
          content,
          senderId,
          conversationId: conversation.id,
        },
        include: {
          sender: {
            select: participantSelect,
          },
        },
      });

      await tx.conversation.update({
        where: { id: conversation.id },
        data: {
          updatedAt: new Date(),
        },
      });

      return message;
    });

    if (receiver.email) {
      sendNewMessageEmail(
        receiver.email,
        conversationMessage.sender?.name ?? "A fellow student",
      );
    }

    return NextResponse.json(conversationMessage, { status: 201 });
  } catch (error) {
    console.error("Failed to send message", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
      },
      orderBy: {
        updatedAt: "desc",
      },
      include: {
        userA: {
          select: participantSelect,
        },
        userB: {
          select: participantSelect,
        },
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          include: {
            sender: {
              select: participantSelect,
            },
          },
        },
      },
    });

    return NextResponse.json(conversations);
  } catch (error) {
    console.error("Failed to fetch conversations", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
