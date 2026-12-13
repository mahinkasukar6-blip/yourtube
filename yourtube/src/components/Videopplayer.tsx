
"use client";

import { useRef, useState, useEffect } from "react";

interface VideoPlayerProps {
  video: {
    _id: string;
    videotitle: string;
    filepath: string;
  };
  onVideoEnded?: () => void;
}

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"
).replace(/\/+$/, "");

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

export default function VideoPlayer({
  video,
  onVideoEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastSavedRef = useRef(0);
  const resumePositionRef = useRef(0);

  const [speed, setSpeed] = useState("1");
  const [theme, setTheme] = useState<keyof typeof themes>("ember");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [pipActive, setPipActive] = useState(false);
  const [resumePrompt, setResumePrompt] = useState(false);
  const [savedPosition, setSavedPosition] = useState(0);

  const currentTheme = themes[theme];

  // Correct video URL handling
  const videoPath = video?.filepath?.replace(/\\/g, "/").trim() || "";

  const isAbsoluteUrl = /^https?:\/\//i.test(videoPath);

  const uploadsIndex = videoPath.toLowerCase().indexOf("uploads/");

  const cleanVideoPath =
    uploadsIndex >= 0
      ? videoPath.slice(uploadsIndex)
      : videoPath.replace(/^\/+/, "");

  const videoUrl = !videoPath
    ? ""
    : isAbsoluteUrl
      ? videoPath
      : `${BACKEND_URL}/${cleanVideoPath
          .split("/")
          .filter(Boolean)
          .map(encodeURIComponent)
          .join("/")}`;

  const progressKey = `yourTube-progress-${video?._id}`;

  // Get saved progress
  const getSavedProgress = () => {
    try {
      return Number(localStorage.getItem(progressKey) || 0);
    } catch {
      return 0;
    }
  };

  // Save progress
  const saveProgress = (time: number) => {
    try {
      if (time > 0) {
        localStorage.setItem(progressKey, String(time));
      }
    } catch {
      // Storage may be unavailable
    }
  };

  // Clear progress
  const clearProgress = () => {
    try {
      localStorage.removeItem(progressKey);
    } catch {
      // Storage may be unavailable
    }
  };

  // Metadata loaded
  const handleLoadedMetadata = (
    e: React.SyntheticEvent<HTMLVideoElement>
  ) => {
    const videoElement = e.currentTarget;
    const videoDuration = videoElement.duration;

    setDuration(
      Number.isFinite(videoDuration) ? videoDuration : 0
    );

    setCurrentTime(videoElement.currentTime || 0);

    const saved = getSavedProgress();

    if (
      saved > 5 &&
      Number.isFinite(videoDuration) &&
      saved < videoDuration - 5
    ) {
      resumePositionRef.current = saved;
      setSavedPosition(saved);
      setResumePrompt(true);
    } else {
      resumePositionRef.current = 0;
      setResumePrompt(false);
    }
  };

  // Resume playback
  const resumeVideo = () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    videoElement.currentTime = resumePositionRef.current;
    setCurrentTime(resumePositionRef.current);
    setResumePrompt(false);

    videoElement.play().catch(() => {});
  };

  // Start from beginning
  const startFromBeginning = () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    clearProgress();

    videoElement.currentTime = 0;
    setCurrentTime(0);
    resumePositionRef.current = 0;
    setResumePrompt(false);

    videoElement.play().catch(() => {});
  };

  // Playback speed
  const handleSpeedChange = (value: string) => {
    setSpeed(value);

    if (videoRef.current) {
      videoRef.current.playbackRate = Number(value);
    }
  };

  // Play / Pause
  const togglePlay = () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    if (videoElement.paused) {
      videoElement.play().catch(() => {});
    } else {
      videoElement.pause();
    }
  };

  // Seek forward/backward
  const skip = (seconds: number) => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const maxTime = Number.isFinite(videoElement.duration)
      ? videoElement.duration
      : 0;

    const newTime = Math.max(
      0,
      Math.min(maxTime, videoElement.currentTime + seconds)
    );

    videoElement.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Seek bar
  const handleSeek = (value: number) => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const maxTime = Number.isFinite(videoElement.duration)
      ? videoElement.duration
      : duration;

    const newTime = Math.max(0, Math.min(maxTime, value));

    videoElement.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Volume
  const handleVolume = (value: number) => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    videoElement.volume = value;
    setVolume(value);

    if (value > 0) {
      videoElement.muted = false;
      setMuted(false);
    } else {
      videoElement.muted = true;
      setMuted(true);
    }
  };

  // Mute
  const toggleMute = () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    videoElement.muted = !videoElement.muted;
    setMuted(videoElement.muted);
  };

  // Fullscreen
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Picture-in-Picture
  const togglePiP = async () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await videoElement.requestPictureInPicture();
      } else {
        alert("Picture-in-Picture is not supported in this browser.");
      }
    } catch (error) {
      console.error("Picture-in-Picture error:", error);
    }
  };

  // Format time
  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return "0:00";

    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);

    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Reset player when a new video is selected
  useEffect(() => {
    setResumePrompt(false);
    setSavedPosition(0);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(false);
    resumePositionRef.current = 0;
    lastSavedRef.current = 0;

    const videoElement = videoRef.current;

    if (videoElement) {
      videoElement.pause();
      videoElement.currentTime = 0;
    }
  }, [video?._id]);

  // Keyboard controls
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

      if (e.key === "Escape" && theaterMode) {
        setTheaterMode(false);
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          e.stopPropagation();
          if (e.repeat) return;
          togglePlay();
          break;

        case "ArrowLeft":
          e.preventDefault();
          skip(-5);
          break;

        case "ArrowRight":
          e.preventDefault();
          skip(5);
          break;

        case "ArrowUp":
          e.preventDefault();
          handleVolume(
            Math.min(1, videoElement.volume + 0.1)
          );
          break;

        case "ArrowDown":
          e.preventDefault();
          handleVolume(
            Math.max(0, videoElement.volume - 0.1)
          );
          break;

        case "KeyM":
          e.preventDefault();
          e.stopPropagation();
          toggleMute();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyboard, true);

    return () => {
      document.removeEventListener("keydown", handleKeyboard, true);
    };
  }, [theaterMode]);

  // Save progress every 5 seconds
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleProgressSave = () => {
      const time = videoElement.currentTime;

      if (time > 0 && time - lastSavedRef.current >= 5) {
        saveProgress(time);
        lastSavedRef.current = time;
      }
    };

    videoElement.addEventListener("timeupdate", handleProgressSave);

    return () => {
      saveProgress(videoElement.currentTime);
      videoElement.removeEventListener(
        "timeupdate",
        handleProgressSave
      );
    };
  }, [video?._id]);

  // Video ended - autoplay next
  const handleVideoEnded = () => {
    clearProgress();
    setCurrentTime(0);
    setPlaying(false);
    lastSavedRef.current = 0;

    onVideoEnded?.();
  };

  // PiP event tracking
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleEnterPiP = () => setPipActive(true);
    const handleLeavePiP = () => setPipActive(false);

    videoElement.addEventListener(
      "enterpictureinpicture",
      handleEnterPiP
    );

    videoElement.addEventListener(
      "leavepictureinpicture",
      handleLeavePiP
    );

    return () => {
      videoElement.removeEventListener(
        "enterpictureinpicture",
        handleEnterPiP
      );

      videoElement.removeEventListener(
        "leavepictureinpicture",
        handleLeavePiP
      );
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`${
        theaterMode
          ? "fixed top-16 left-0 z-[100] w-screen aspect-video max-h-[calc(100vh-4rem)] rounded-none shadow-2xl"
          : "relative w-full aspect-video rounded-xl"
      } overflow-hidden group`}
      style={{
        backgroundColor: currentTheme.background,
        border: theaterMode
          ? "none"
          : `2px solid ${currentTheme.border}`,
      }}
    >
      <video
        key={video?._id}
        ref={videoRef}
        className="w-full h-full object-contain"
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) =>
          setCurrentTime(e.currentTarget.currentTime)
        }
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={(e) =>
          setDuration(
            Number.isFinite(e.currentTarget.duration)
              ? e.currentTarget.duration
              : 0
          )
        }
        onEnded={handleVideoEnded}
      >
        <source src={videoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      {/* Resume Playback Prompt */}
      {resumePrompt && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div
            className="rounded-xl p-5 text-center shadow-2xl max-w-xs w-full mx-4"
            style={{
              backgroundColor: currentTheme.background,
              border: `1px solid ${currentTheme.border}`,
            }}
          >
            <h3
              className="text-lg font-bold mb-2"
              style={{ color: currentTheme.accent }}
            >
              Resume video?
            </h3>

            <p className="text-sm text-white/80 mb-4">
              You stopped at {formatTime(savedPosition)}.
            </p>

            <div className="flex gap-3 justify-center">
              <button
                onClick={resumeVideo}
                className="px-4 py-2 rounded-lg font-semibold"
                style={{
                  backgroundColor: currentTheme.border,
                  color: currentTheme.accent,
                }}
              >
                Resume
              </button>

              <button
                onClick={startFromBeginning}
                className="px-4 py-2 rounded-lg font-semibold border border-white/20 text-white hover:bg-white/10"
              >
                Start Over
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme selector */}
      <div className="absolute top-3 left-3 z-30">
        <select
          value={theme}
          onChange={(e) =>
            setTheme(e.target.value as keyof typeof themes)
          }
          className="rounded-lg px-3 py-1.5 text-sm font-medium outline-none"
          style={{
            backgroundColor: currentTheme.background,
            color: currentTheme.accent,
            border: `1px solid ${currentTheme.border}`,
          }}
        >
          <option value="original">Original</option>
          <option value="ember">Ember Fantasy</option>
        </select>
      </div>

      {/* Playback speed */}
      <div className="absolute top-3 right-3 z-30">
        <select
          value={speed}
          onChange={(e) => handleSpeedChange(e.target.value)}
          className="rounded-lg px-3 py-1.5 text-sm font-medium outline-none"
          style={{
            backgroundColor: currentTheme.background,
            color: currentTheme.accent,
            border: `1px solid ${currentTheme.border}`,
          }}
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

      {/* Custom controls */}
      <div
        className="absolute bottom-0 left-0 right-0 z-20 px-2 sm:px-3 pb-2 sm:pb-3 pt-10 sm:pt-12 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
        style={{
          background: "linear-gradient(transparent, rgba(15,10,20,0.95))",
        }}
      >
        {/* Progress bar */}
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 1}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          onChange={(e) => handleSeek(Number(e.target.value))}
          disabled={!duration}
          className="w-full h-1.5 cursor-pointer mb-2 accent-[#D47545] disabled:cursor-not-allowed"
          style={{ accentColor: currentTheme.border }}
          aria-label="Video progress"
        />

        {/* Control buttons */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            onClick={togglePlay}
            className="text-xl font-bold hover:scale-110 transition-transform"
            style={{ color: currentTheme.accent }}
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "❚❚" : "▶"}
          </button>

          <button
            onClick={() => skip(-5)}
            className="text-sm font-semibold hover:scale-110"
            style={{ color: currentTheme.accent }}
            aria-label="Rewind 5 seconds"
          >
            ↶ 5
          </button>

          <button
            onClick={() => skip(5)}
            className="text-sm font-semibold hover:scale-110"
            style={{ color: currentTheme.accent }}
            aria-label="Forward 5 seconds"
          >
            5 ↷
          </button>

          <span
            className="text-xs tabular-nums"
            style={{ color: currentTheme.accent }}
          >
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
            {/* Mute */}
            <button
              onClick={toggleMute}
              className="text-lg"
              style={{ color: currentTheme.accent }}
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted || volume === 0 ? "🔇" : "🔊"}
            </button>

            {/* Volume */}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => handleVolume(Number(e.target.value))}
              className="w-12 sm:w-16 accent-[#D47545]"
              style={{ accentColor: currentTheme.border }}
              aria-label="Volume"
            />

            {/* Theater Mode */}
            <button
              onClick={() => setTheaterMode((prev) => !prev)}
              className="text-sm font-semibold px-2 py-1 rounded hover:bg-white/10 transition"
              style={{ color: currentTheme.accent }}
              aria-label={
                theaterMode ? "Exit theater mode" : "Theater mode"
              }
              title={
                theaterMode ? "Exit Theater Mode" : "Theater Mode"
              }
            >
              {theaterMode ? "▣ Exit Theater" : "▭ Theater"}
            </button>

            {/* Picture-in-Picture */}
            <button
              onClick={togglePiP}
              className="text-sm font-semibold px-2 py-1 rounded hover:bg-white/10 transition"
              style={{ color: currentTheme.accent }}
              title={
                pipActive
                  ? "Exit Picture-in-Picture"
                  : "Picture-in-Picture"
              }
              aria-label="Picture-in-Picture"
            >
              {pipActive ? "▣ PiP On" : "▣ PiP"}
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="text-lg"
              style={{ color: currentTheme.accent }}
              aria-label="Fullscreen"
              title="Fullscreen"
            >
              ⛶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
