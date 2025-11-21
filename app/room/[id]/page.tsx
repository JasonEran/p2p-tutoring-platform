'use client';

import { use } from "react";
import dynamic from "next/dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

const sanitizeChannelName = (value: string) => {
  const allowed = value
    .split("")
    .filter((char) =>
      /[a-zA-Z0-9 !#$%&()+\-:;<=.>?@\[\]^_{|}~,]/.test(char),
    )
    .join("");
  const trimmed = allowed.trim();
  return trimmed.slice(0, 63) || `session-${Date.now()}`;
};

const RoomClient = dynamic(() => import("./room-client"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-black text-white">
      <p>Initializing virtual classroom...</p>
    </div>
  ),
});

export default function RoomPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const rawId = resolvedParams?.id ?? "";
  const channelId = sanitizeChannelName(rawId);
  const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID ?? "";

  if (!appId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <p>
          Missing Agora credentials. Please set NEXT_PUBLIC_AGORA_APP_ID before
          joining a room.
        </p>
      </div>
    );
  }

  return <RoomClient channelId={channelId} appId={appId} />;
}

