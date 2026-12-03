
"use client";

import { useRef, useState, useEffect } from "react";

interface VideoPlayerProps {
  video: {
    _id: string;
    videotitle: string;
    filepath: string;
  };
}

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

const themes = {
  original: {
    label: "Original",
    background: "#000000",
    accent: "#FFFFFF",
    border: "#333333",
  },
  ember: {
    label: "Ember Fantasy",
    background: "#492B42",
    accent: "#F9CD89",
    border: "#D47545",
  },
};

export default function VideoPlayer({ video }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState("1");
  const [theme, setTheme] = useState<keyof typeof themes>("original");

  const currentTheme = themes[theme];

  const videoPath = video?.filepath?.replace(/\\/g, "/");

  const videoUrl = videoPath
    ? `${BACKEND_URL}/${videoPath.split("/").map(encodeURIComponent).join("/")}`
    : "";

  const handleSpeedChange = (value: string) => {
    setSpeed(value);

    if (videoRef.current) {
      videoRef.current.playbackRate = Number(value);
    }
  };

  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      const videoElement = videoRef.current;
      if (!videoElement) return;

      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          e.stopPropagation();
          if (e.repeat) return;

          if (videoElement.paused) {
            videoElement.play().catch(() => {});
          } else {
            videoElement.pause();
          }
          break;

        case "ArrowLeft":
          e.preventDefault();
          videoElement.currentTime = Math.max(
            0,
            videoElement.currentTime - 5
          );
          break;

        case "ArrowRight":
          e.preventDefault();
          videoElement.currentTime = Math.min(
            videoElement.duration || Infinity,
            videoElement.currentTime + 5
          );
          break;

        case "ArrowUp":
          e.preventDefault();
          videoElement.volume = Math.min(
            1,
            videoElement.volume + 0.1
          );
          break;

        case "ArrowDown":
          e.preventDefault();
          videoElement.volume = Math.max(
            0,
            videoElement.volume - 0.1
          );
          break;

        case "KeyM":
          e.preventDefault();
          e.stopPropagation();
          videoElement.muted = !videoElement.muted;
          break;
      }
    };

    document.addEventListener("keydown", handleKeyboard, true);

    return () => {
      document.removeEventListener("keydown", handleKeyboard, true);
    };
  }, []);

  return (
    <div
      className="aspect-video rounded-xl overflow-hidden relative"
      style={{
        backgroundColor: currentTheme.background,
        border: `2px solid ${currentTheme.border}`,
      }}
    >
      <video
        ref={videoRef}
        className="w-full h-full accent-[#D47545]"
        controls
        playsInline
        preload="metadata"
      >
        <source src={videoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Player Theme */}
      <div className="absolute top-3 left-3 z-20">
        <select
          value={theme}
          onChange={(e) =>
            setTheme(e.target.value as keyof typeof themes)
          }
          className="rounded-xl px-3 py-1.5 text-sm font-medium shadow-lg cursor-pointer"
          style={{
            backgroundColor: currentTheme.background,
            color: currentTheme.accent,
            border: `1px solid ${currentTheme.border}`,
          }}
          aria-label="Player theme"
        >
          <option value="original">Original</option>
          <option value="ember">Ember Fantasy</option>
        </select>
      </div>

      {/* Playback Speed */}
      <div className="absolute top-3 right-3 z-20">
        <select
          value={speed}
          onChange={(e) => handleSpeedChange(e.target.value)}
          className="rounded-xl px-3 py-1.5 text-sm font-medium shadow-lg cursor-pointer"
          style={{
            backgroundColor: currentTheme.background,
            color: currentTheme.accent,
            border: `1px solid ${currentTheme.border}`,
          }}
          aria-label="Playback speed"
        >
          <option value="0.25">0.25x</option>
          <option value="0.5">0.5x</option>
          <option value="0.75">0.75x</option>
          <option value="1">Normal (1x)</option>
          <option value="1.25">1.25x</option>
          <option value="1.5">1.5x</option>
          <option value="1.75">1.75x</option>
          <option value="2">2x</option>
        </select>
      </div>
    </div>
  );
}
