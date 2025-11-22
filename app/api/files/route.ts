import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

import { getOssClient } from "@/lib/oss";

function toWebStream(body: unknown): globalThis.ReadableStream | null {
  if (!body) {
    return null;
  }

  if (body instanceof Readable) {
    return Readable.toWeb(body) as globalThis.ReadableStream;
  }

  if (body instanceof Blob) {
    return (body as Blob).stream() as globalThis.ReadableStream;
  }

  if (body instanceof ReadableStream) {
    return body as globalThis.ReadableStream;
  }

  return null;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const keyParam = searchParams.get("key");

    if (!keyParam) {
      return NextResponse.json({ error: "File key is required." }, { status: 400 });
    }

    const objectKey = decodeURIComponent(keyParam).replace(/^\/+/, "");

    if (!objectKey || objectKey.includes("..")) {
      return NextResponse.json({ error: "Invalid file key." }, { status: 400 });
    }

    const { client, config } = getOssClient();
    const command = new GetObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
    });

    const result = await client.send(command);
    const bodyStream = toWebStream(result.Body);

    if (!bodyStream) {
      return NextResponse.json(
        { error: "Failed to read file stream." },
        { status: 500 },
      );
    }

    const filename = objectKey.split("/").pop() ?? "file";

    return new Response(bodyStream, {
      status: 200,
      headers: {
        "Content-Type": result.ContentType || "application/octet-stream",
        ...(result.ContentLength
          ? { "Content-Length": result.ContentLength.toString() }
          : {}),
        "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Failed to fetch syllabus file", error);

    const err = error as {
      name?: string;
      $metadata?: { httpStatusCode?: number };
    };

    if (
      err?.name === "NoSuchKey" ||
      err?.$metadata?.httpStatusCode === 404
    ) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    return NextResponse.json(
      { error: "Failed to retrieve syllabus." },
      { status: 500 },
    );
  }
}
