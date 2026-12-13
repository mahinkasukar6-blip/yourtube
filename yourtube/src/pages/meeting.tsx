
import { useEffect, useRef } from "react";
import { useRouter } from "next/router";

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

export default function MeetingPage() {
  const meetingRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady || !meetingRef.current) return;

    let zp: any = null;
    let isMounted = true;

    const roomID =
      typeof router.query.roomID === "string"
        ? router.query.roomID
        : "youtube-meeting-room";

    const userID =
      "user_" + Math.random().toString(36).slice(2, 10);

    const userName = "YouTube User";

    async function startMeeting() {
      try {
        const { ZegoUIKitPrebuilt } = await import(
          "@zegocloud/zego-uikit-prebuilt"
        );

        if (!isMounted || !meetingRef.current) return;

        const response = await fetch(
          `${API_BASE}/zego/token?userID=${encodeURIComponent(
            userID
          )}&roomID=${encodeURIComponent(roomID)}`
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.error || "Token generation failed"
          );
        }

        const { token, appID } = await response.json();

        if (!isMounted || !meetingRef.current) return;

        const kitToken =
          ZegoUIKitPrebuilt.generateKitTokenForProduction(
            appID,
            token,
            roomID,
            userID,
            userName
          );

        zp = ZegoUIKitPrebuilt.create(kitToken);

        if (!isMounted || !meetingRef.current) {
          zp.destroy();
          return;
        }

        zp.joinRoom({
          container: meetingRef.current,

          scenario: {
            mode: ZegoUIKitPrebuilt.VideoConference,
          },

          showPreJoinView: true,

          turnOnCameraWhenJoining: true,
          turnOnMicrophoneWhenJoining: true,

          showMyCameraToggleButton: true,
          showMyMicrophoneToggleButton: true,
          showAudioVideoSettingsButton: true,

          showScreenSharingButton: true,
          showTextChat: true,
          showUserList: true,

          sharedLinks: [
            {
              name: "Join Meeting",
              url: `${window.location.origin}/meeting?roomID=${encodeURIComponent(
                roomID
              )}`,
            },
          ],

          onJoinRoom: () => {
            console.log("Successfully joined Zego meeting");
          },
        });
      } catch (error) {
        console.error("Meeting error:", error);
      }
    }

    startMeeting();

    return () => {
      isMounted = false;

      if (zp) {
        zp.destroy();
        zp = null;
      }
    };
  }, [router.isReady, router.query.roomID]);

  return (
    <div
      ref={meetingRef}
      style={{
        width: "100%",
        height: "100vh",
      }}
    />
  );
}
