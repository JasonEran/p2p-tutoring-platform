import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { Buffer } from "node:buffer";
import { NextResponse } from "next/server";

import { getOssClient } from "@/lib/oss";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

let bucketVerified = false;

async function ensureBucket(client: S3Client, bucket: string) {
  if (bucketVerified) {
    return;
  }

  try {
    await client.send(
      new HeadBucketCommand({
        Bucket: bucket,
      }),
    );
    bucketVerified = true;
  } catch (error) {
    const err = error as { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } };
    const isMissing =
      err?.name === "NotFound" ||
      err?.Code === "NoSuchBucket" ||
      err?.$metadata?.httpStatusCode === 404;

    if (isMissing) {
      await client.send(
        new CreateBucketCommand({
          Bucket: bucket,
        }),
      );
      bucketVerified = true;
      return;
    }

    const message =
      error instanceof Error ? error.message : "Failed to verify bucket.";
    throw new Error(message);
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "A file must be provided." },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must be 5MB or less." },
        { status: 400 },
      );
    }

    const { client, config } = getOssClient();

    await ensureBucket(client, config.bucket);

    const originalName =
      (typeof File !== "undefined" && file instanceof File && file.name) ||
      "upload";

    const sanitizedOriginalName = originalName
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]/g, "-");

    const objectKey = `syllabus-${Date.now()}-${randomUUID()}-${sanitizedOriginalName}`;

    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const putCommand = new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      Body: fileBuffer,
      ContentLength: fileBuffer.length,
      ContentType: file.type || "application/octet-stream",
      ACL: "public-read",
    });

    await client.send(putCommand);

    const baseUrl =
      process.env.OSS_PUBLIC_URL?.replace(/\/$/, "") ||
      config.endpoint.replace(/\/$/, "");

    const publicUrl = `${baseUrl}/${config.bucket}/${objectKey}`;
    const proxyUrl = `/api/files?key=${encodeURIComponent(objectKey)}`;

    return NextResponse.json(
      { url: proxyUrl, key: objectKey, publicUrl },
      { status: 201 },
    );
  } catch (error) {
    console.error("Upload failed", error);
    const message =
      error instanceof Error ? error.message : "Failed to upload file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
