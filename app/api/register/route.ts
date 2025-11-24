import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import { sendWelcomeEmail } from "@/lib/mail";
import prisma from "@/lib/prisma";
import { logActivity } from "@/lib/logger";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password =
      typeof body?.password === "string" ? body.password : "";
    const roleInput =
      typeof body?.role === "string" ? body.role.trim().toUpperCase() : "";
    const universityId =
      typeof body?.universityId === "string" ? body.universityId.trim() : "";
    const inviteCode =
      typeof body?.inviteCode === "string" ? body.inviteCode.trim() : "";

    const serverInviteCode = process.env.REGISTRATION_INVITE_CODE;

    if (!serverInviteCode) {
      console.error("REGISTRATION_INVITE_CODE is not configured.");
      return NextResponse.json(
        { error: "Registrations are temporarily disabled." },
        { status: 403 },
      );
    }

    if (!inviteCode || inviteCode !== serverInviteCode) {
      return NextResponse.json(
        { error: "Invalid Invite Code" },
        { status: 403 },
      );
    }

    if (!name || !email || !password || !roleInput || !universityId) {
      return NextResponse.json(
        { error: "name, email, password, role, and universityId are required." },
        { status: 400 },
      );
    }

    if (roleInput !== "STUDENT" && roleInput !== "TUTOR") {
      return NextResponse.json(
        { error: "role must be STUDENT or TUTOR." },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered." },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: roleInput,
        universityId,
      },
    });

    sendWelcomeEmail(user.email, user.name ?? "");
    await logActivity("USER_REGISTER", { email: user.email, role: user.role });

    return NextResponse.json({ message: "User created." }, { status: 201 });
  } catch (error) {
    console.error("Failed to register user", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
