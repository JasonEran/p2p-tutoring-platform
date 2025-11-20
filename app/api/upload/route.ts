import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { Buffer } from "node:buffer";
import { NextResponse } from "next/server";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

type OssConfig = {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  region: string;
};

let cachedConfig: OssConfig | null = null;
let cachedClient: S3Client | null = null;

function loadOssConfig(): OssConfig {
  const endpoint = process.env.OSS_ENDPOINT;
  const accessKeyId = process.env.OSS_ACCESS_KEY;
  const secretAccessKey = process.env.OSS_SECRET_KEY;
  const bucket = process.env.OSS_BUCKET_NAME;

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Missing OSS configuration. Please ensure OSS_ENDPOINT, OSS_ACCESS_KEY, OSS_SECRET_KEY, and OSS_BUCKET_NAME are set.",
    );
  }

  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucket,
    region: process.env.OSS_REGION || "us-east-1",
  };
}

function getClientAndConfig() {
  if (!cachedConfig) {
    cachedConfig = loadOssConfig();
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: cachedConfig.region,
      endpoint: cachedConfig.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: cachedConfig.accessKeyId,
        secretAccessKey: cachedConfig.secretAccessKey,
      },
    });
  }

  return { client: cachedClient, config: cachedConfig };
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

    const { client, config } = getClientAndConfig();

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
    });

    await client.send(putCommand);

    const baseUrl =
      process.env.OSS_PUBLIC_URL?.replace(/\/$/, "") ||
      config.endpoint.replace(/\/$/, "");

    const fileUrl = `${baseUrl}/${config.bucket}/${objectKey}`;

    return NextResponse.json({ url: fileUrl }, { status: 201 });
  } catch (error) {
    console.error("Upload failed", error);
    const message =
      error instanceof Error ? error.message : "Failed to upload file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
