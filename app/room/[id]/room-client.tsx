'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  AgoraRTCProvider,
  useRemoteAudioTracks,
  useRemoteUsers,
  useRTCClient,
} from "agora-rtc-react";
import AgoraRTC, {
  IAgoraRTCClient,
  ICameraVideoTrack,
  ILocalAudioTrack,
  IMicrophoneAudioTrack,
} from "agora-rtc-sdk-ng";

type RoomClientProps = {
  channelId: string;
  appId: string;
};

type AgoraReactClient = Parameters<typeof AgoraRTCProvider>[0]["client"];

type VideoCallProps = {
  channelName: string;
  appId: string;
  client: AgoraReactClient;
};

function VideoCall({ channelName, appId, client }: VideoCallProps) {
  const router = useRouter();
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [joined, setJoined] = useState(false);
  const [micTrack, setMicTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const [camTrack, setCamTrack] = useState<ICameraVideoTrack | null>(null);
  const [screenTrack, setScreenTrack] = useState<ICameraVideoTrack | null>(null);
  const [screenAudioTrack, setScreenAudioTrack] = useState<ILocalAudioTrack | null>(null);
  const screenClientRef = useRef<IAgoraRTCClient | null>(null);
  const [initializingTracks, setInitializingTracks] = useState(true);
  const [trackError, setTrackError] = useState<string | null>(null);
  const remoteUsers = useRemoteUsers();
  const { audioTracks } = useRemoteAudioTracks(remoteUsers);

  const localVideoRef = useRef<HTMLDivElement | null>(null);
  const localScreenRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoRef = useRef<HTMLDivElement | null>(null);
  const joinStateRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const initTracks = async () => {
      try {
        const [mic, cam] = await Promise.all([
          AgoraRTC.createMicrophoneAudioTrack(),
          AgoraRTC.createCameraVideoTrack(),
        ]);
        if (cancelled) {
          mic.close();
          cam.close();
          return;
        }
        setMicTrack(mic);
        setCamTrack(cam);
      } catch (error) {
        console.error("Failed to initialize local tracks", error);
        if (!cancelled) {
          setTrackError(
            "Unable to access your microphone or camera. Please check browser permissions.",
          );
        }
      } finally {
        if (!cancelled) {
          setInitializingTracks(false);
        }
      }
    };

    initTracks();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!appId || !channelName || joinStateRef.current) return;
    let mounted = true;
    const rtcUid = Math.max(1, Math.floor(Math.random() * 65000));

    const joinChannel = async () => {
      try {
        joinStateRef.current = true;
        await client.join(appId, channelName, null, rtcUid);
        if (mounted) {
          setJoined(true);
        }
      } catch (err) {
        console.error("Failed to join channel", err);
        joinStateRef.current = false;
      }
    };

    joinChannel();

    return () => {
      mounted = false;
      joinStateRef.current = false;
      client.leave().catch(() => {});
    };
  }, [appId, channelName, client]);

  useEffect(() => {
    if (!joined) return;
    const tracks = [
      micTrack,
      camTrack,
    ].filter(Boolean) as Array<IMicrophoneAudioTrack | ICameraVideoTrack>;
    if (!tracks.length) return;

    let cancelled = false;
    const publishTracks = async () => {
      try {
        await client.publish(tracks);
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to publish local tracks", err);
        }
      }
    };

    publishTracks();

    return () => {
      cancelled = true;
      client.unpublish(tracks).catch(() => {});
    };
  }, [joined, client, micTrack, camTrack]);

  useEffect(() => {
    audioTracks.forEach((track) => track.play());
  }, [audioTracks]);

  useEffect(() => {
    if (camTrack && localVideoRef.current) {
      camTrack.play(localVideoRef.current, { fit: "contain" });
      return () => {
        camTrack.stop();
      };
    }
    return undefined;
  }, [camTrack]);

  useEffect(() => {
    if (screenTrack && localScreenRef.current) {
      screenTrack.play(localScreenRef.current, { fit: "contain" });
      return () => {
        screenTrack.stop();
      };
    }
    return undefined;
  }, [screenTrack]);

  useEffect(() => {
    const remoteWithVideo = remoteUsers.find((user) => user.videoTrack);
    if (remoteWithVideo?.videoTrack && remoteVideoRef.current) {
      remoteWithVideo.videoTrack.play(remoteVideoRef.current, {
        fit: "cover",
      });
      return () => {
        remoteWithVideo.videoTrack?.stop();
      };
    }
    return undefined;
  }, [remoteUsers]);

  const handleToggleMic = useCallback(async () => {
    if (!micTrack) return;
    const nextState = !micOn;
    await micTrack.setEnabled(nextState);
    setMicOn(nextState);
  }, [micOn, micTrack]);

  const handleToggleCamera = useCallback(async () => {
    if (!camTrack) return;
    const nextState = !camOn;
    await camTrack.setEnabled(nextState);
    setCamOn(nextState);
  }, [camOn, camTrack]);

  const stopScreenShare = useCallback(async () => {
    const screenClient = screenClientRef.current;
    try {
      if (screenTrack) {
        if (screenClient) {
          await screenClient.unpublish(screenTrack).catch(() => {});
        }
        screenTrack.stop();
        screenTrack.close();
        setScreenTrack(null);
      }
      if (screenAudioTrack) {
        if (screenClient) {
          await screenClient.unpublish(screenAudioTrack).catch(() => {});
        }
        screenAudioTrack.stop();
        screenAudioTrack.close();
        setScreenAudioTrack(null);
      }
      if (screenClient) {
        await screenClient.leave().catch(() => {});
        screenClientRef.current = null;
      }
    } catch (err) {
      console.error("Failed to stop screen share", err);
    }
  }, [screenAudioTrack, screenTrack]);

  const handleToggleScreenShare = useCallback(async () => {
    if (screenTrack) {
      await stopScreenShare();
      return;
    }
    try {
      const screenClient = AgoraRTC.createClient({ codec: "vp8", mode: "rtc" });
      screenClientRef.current = screenClient;
      const screenUid = Math.max(1, Math.floor(Math.random() * 65000));
      await screenClient.join(appId, channelName, null, screenUid);

      const screenResult = await AgoraRTC.createScreenVideoTrack(
        {
          encoderConfig: "1080p_1",
        },
        "auto",
      );
      const [videoTrack, audioTrack] = Array.isArray(screenResult)
        ? screenResult
        : [screenResult, null];

      if (videoTrack) {
        await screenClient.publish(videoTrack);
        (videoTrack as ICameraVideoTrack).once("track-ended", () => {
          stopScreenShare().catch(() => {});
        });
        setScreenTrack(videoTrack as ICameraVideoTrack);
      }

      if (audioTrack) {
        await screenClient.publish(audioTrack);
        setScreenAudioTrack(audioTrack);
      }
    } catch (err) {
      console.error("Failed to start screen share", err);
      await stopScreenShare().catch(() => {});
    }
  }, [appId, channelName, stopScreenShare]);

  const handleLeave = useCallback(async () => {
    await stopScreenShare().catch(() => {});
    await client.leave();
    micTrack?.close();
    camTrack?.close();
    setJoined(false);
    router.push("/dashboard");
  }, [client, camTrack, micTrack, router, stopScreenShare]);

  useEffect(
    () => () => {
      micTrack?.stop();
      micTrack?.close();
    },
    [micTrack],
  );

  useEffect(
    () => () => {
      camTrack?.stop();
      camTrack?.close();
    },
    [camTrack],
  );

useEffect(
  () => () => {
    screenTrack?.stop();
    screenTrack?.close();
  },
  [screenTrack],
);

  useEffect(
    () => () => {
      screenAudioTrack?.stop();
      screenAudioTrack?.close();
      screenClientRef.current?.leave().catch(() => {});
      screenClientRef.current = null;
    },
    [screenAudioTrack],
  );

  if (!appId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <p>
          Missing Agora credentials. Please set NEXT_PUBLIC_AGORA_APP_ID to join
          this room.
        </p>
      </div>
    );
  }

  if (trackError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <p>{trackError}</p>
      </div>
    );
  }

  if (initializingTracks) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <p>Preparing your microphone and camera...</p>
      </div>
    );
  }

  const remoteVideoActive = remoteUsers.some((user) => user.videoTrack);

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <div className="relative flex-1">
        <div
          ref={remoteVideoRef}
          className="absolute inset-0 rounded-none bg-gray-900"
        >
          {!remoteVideoActive ? (
            <div className="flex h-full w-full items-center justify-center text-gray-400">
              Waiting for another participant...
            </div>
          ) : null}
        </div>
        <div
          ref={localVideoRef}
          className="absolute bottom-4 right-4 h-40 w-56 rounded-lg border border-white/20 bg-gray-800 shadow-lg"
        />
        {screenTrack ? (
          <div className="absolute bottom-48 right-4 h-32 w-48 rounded-lg border border-white/20 bg-gray-800 shadow-lg">
            <div
              ref={localScreenRef}
              className="h-full w-full overflow-hidden rounded-lg"
            />
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-center gap-3 bg-black/80 px-6 py-4">
        <button
          type="button"
          onClick={handleToggleMic}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            micOn ? "bg-white/10" : "bg-red-600"
          }`}
        >
          {micOn ? "Mute" : "Unmute"}
        </button>
        <button
          type="button"
          onClick={handleToggleCamera}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            camOn ? "bg-white/10" : "bg-red-600"
          }`}
        >
          {camOn ? "Turn Off Camera" : "Turn On Camera"}
        </button>
        <button
          type="button"
          onClick={handleToggleScreenShare}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            screenTrack ? "bg-green-600" : "bg-white/10"
          }`}
        >
          {screenTrack ? "Stop Sharing" : "Share Screen"}
        </button>
        <button
          type="button"
          onClick={handleLeave}
          className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold"
        >
          Leave
        </button>
      </div>
    </div>
  );
}

function RoomClient({ channelId, appId }: RoomClientProps) {
  const baseClient = useMemo<AgoraReactClient>(
    () =>
      AgoraRTC.createClient({ codec: "vp8", mode: "rtc" }) as unknown as AgoraReactClient,
    [],
  );
  const client = useRTCClient(baseClient);

  return (
    <AgoraRTCProvider client={client}>
      <VideoCall channelName={channelId} appId={appId} client={client} />
    </AgoraRTCProvider>
  );
}

export default RoomClient;
