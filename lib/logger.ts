'use server';

import prisma from "./prisma";

type Serializable = Record<string, unknown> | string | number | boolean | null;

export async function logActivity(action: string, details?: Serializable) {
  const payload =
    typeof details === "string" ? details : JSON.stringify(details ?? {});

  try {
    await prisma.systemLog.create({
      data: {
        action,
        details: payload,
      },
    });
  } catch (error) {
    console.error("Failed to persist system log", error);
  }

  console.log(`[SystemLog] ${action}`, details ?? null);
}
