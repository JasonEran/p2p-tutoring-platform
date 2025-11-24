import { GetObjectCommand } from "@aws-sdk/client-s3";
import { PDFParse } from "pdf-parse";
import { Buffer } from "node:buffer";
import { Readable } from "node:stream";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { getOssClient } from "@/lib/oss";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

let workerReady = false;

function ensurePdfWorker() {
  if (workerReady) {
    return;
  }

  const workerSrc = path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "legacy",
    "build",
    "pdf.worker.mjs",
  );

  PDFParse.setWorker(pathToFileURL(workerSrc).href);
  workerReady = true;
}

type Params = {
  params: Promise<{
    id: string;
  }>;
};

function extractObjectKey(url: string | null | undefined): string | null {
  if (!url) return null;

  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/api/files")) {
    const searchParams = new URLSearchParams(trimmed.split("?")[1] ?? "");
    const keyParam = searchParams.get("key");
    return keyParam ? decodeURIComponent(keyParam).replace(/^\/+/, "") : null;
  }

  if (!trimmed.startsWith("http")) {
    return trimmed.replace(/^\/+/, "");
  }

  try {
    const parsed = new URL(trimmed);
    let path = parsed.pathname.replace(/^\/+/, "");

    if (!path) {
      return null;
    }

    const bucket = process.env.OSS_BUCKET_NAME;
    if (bucket) {
      const prefix = `${bucket}/`;
      if (path.startsWith(prefix)) {
        path = path.slice(prefix.length);
      }
    } else {
      const segments = path.split("/");
      if (segments.length > 1) {
        path = segments.slice(1).join("/");
      }
    }

    return path;
  } catch {
    return null;
  }
}

async function streamToBuffer(
  stream: Readable | ReadableStream | Blob | null | undefined,
): Promise<Buffer> {
  if (!stream) {
    throw new Error("Unable to read file stream.");
  }

  if (stream instanceof Readable) {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      if (typeof chunk === "string") {
        chunks.push(Buffer.from(chunk));
      } else if (chunk instanceof Buffer) {
        chunks.push(chunk);
      } else {
        chunks.push(Buffer.from(chunk));
      }
    }
    return Buffer.concat(chunks);
  }

  if (stream instanceof Blob) {
    return Buffer.from(await stream.arrayBuffer());
  }

  if (stream instanceof ReadableStream) {
    const reader = stream.getReader();
    const chunks: Buffer[] = [];
    let result = await reader.read();
    while (!result.done) {
      chunks.push(Buffer.from(result.value));
      result = await reader.read();
    }
    return Buffer.concat(chunks);
  }

  throw new Error("Unsupported stream type.");
}

export async function POST(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as { id?: string | null; role?: string | null } | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    ensurePdfWorker();

    const { id: courseId } = await params;

    if (!courseId) {
      return NextResponse.json(
        { error: "Course id is required." },
        { status: 400 },
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { syllabusUrl: true },
    });

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const objectKey = extractObjectKey(course.syllabusUrl);
    if (!objectKey) {
      return NextResponse.json(
        { error: "Course does not have an uploaded syllabus." },
        { status: 400 },
      );
    }

    const { client, config } = getOssClient();
    const object = await client.send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: objectKey,
      }),
    );

    const buffer = await streamToBuffer(
      object.Body as Readable | ReadableStream | Blob,
    );

    let parser: PDFParse | null = null;
    let text = "";
    try {
      parser = new PDFParse({
        data: buffer,
      });
      const parsed = await parser.getText({ pageJoiner: "\n" });
      text = parsed.text?.trim() ?? "";
    } finally {
      await parser?.destroy?.().catch(() => undefined);
    }

    await prisma.course.update({
      where: { id: courseId },
      data: { syllabusText: text || null },
    });

    return NextResponse.json({
      message: "Syllabus parsed successfully.",
      preview: text.slice(0, 500),
      length: text.length,
    });
  } catch (error) {
    console.error("Failed to parse syllabus", error);
    return NextResponse.json(
      { error: "Failed to parse syllabus PDF." },
      { status: 500 },
    );
  }
}
