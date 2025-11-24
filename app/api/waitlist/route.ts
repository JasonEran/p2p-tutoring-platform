import { NextResponse } from "next/server";

import { sendWaitlistEmail } from "@/lib/mail";
import prisma from "@/lib/prisma";
import { logActivity } from "@/lib/logger";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const university =
      typeof body?.university === "string" ? body.university.trim() : "";
    const role = typeof body?.role === "string" ? body.role.trim() : "";
    const course =
      typeof body?.course === "string" ? body.course.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

    if (!email || !university) {
      return NextResponse.json(
        { error: "Email and university are required." },
        { status: 400 },
      );
    }

    const entry = await prisma.waitlist.create({
      data: {
        email,
        university,
        role: role || "STUDENT",
        courseOfInterest: course || null,
        phone: phone || null,
      },
    });

    await logActivity("WAITLIST_JOIN", {
      email,
      university,
      role: role || "STUDENT",
    });

    await sendWaitlistEmail(email, {
      subject: "You're on the list!",
      firstName: email.split("@")[0] ?? "Friend",
    }).catch((error) => {
      console.error("Failed to send waitlist email", error);
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error("Failed to join waitlist", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
