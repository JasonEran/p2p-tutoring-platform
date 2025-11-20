import { S3Client } from "@aws-sdk/client-s3";

export type OssConfig = {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  region: string;
};

let cachedConfig: OssConfig | null = null;
let cachedClient: S3Client | null = null;

function loadConfig(): OssConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const endpoint = process.env.OSS_ENDPOINT;
  const accessKeyId = process.env.OSS_ACCESS_KEY;
  const secretAccessKey = process.env.OSS_SECRET_KEY;
  const bucket = process.env.OSS_BUCKET_NAME;

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Missing OSS configuration. Please set OSS_ENDPOINT, OSS_ACCESS_KEY, OSS_SECRET_KEY, and OSS_BUCKET_NAME.",
    );
  }

  cachedConfig = {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucket,
    region: process.env.OSS_REGION || "us-east-1",
  };

  return cachedConfig;
}

export function getOssClient() {
  const config = loadConfig();

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  return { client: cachedClient, config };
}
