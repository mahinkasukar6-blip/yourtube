
import React, { useEffect, useState } from "react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  Clock,
  Download,
  MoreHorizontal,
  Share,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useUser } from "@/lib/AuthContext";
import axiosInstance from "@/lib/axiosinstance";

const VideoInfo = ({ video }: any) => {
  const [likes, setlikes] = useState(video.Like || 0);
  const [dislikes, setDislikes] = useState(video.Dislike || 0);
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [isWatchLater, setIsWatchLater] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);

  const userContext: any = useUser();
  const user = userContext?.user;

  // Extract uploader MongoDB ID
  const rawChannelId =
    video?.uploader && typeof video.uploader === "object"
      ? video.uploader._id || video.uploader.id
      : video?.uploader;

  const channelId =
    rawChannelId != null ? String(rawChannelId) : "";

  // Validate MongoDB ObjectId
  const validChannelId = /^[a-fA-F0-9]{24}$/.test(channelId);

  // Debug information
  useEffect(() => {
    console.log("========== VIDEO DEBUG ==========");
    console.log("Video title:", video?.videotitle);
    console.log("Uploader:", video?.uploader);
    console.log("Channel ID:", channelId);
    console.log("Valid ID:", validChannelId);
    console.log("Logged-in user ID:", user?._id);
    console.log(
      "Is own channel:",
      user?._id ? String(user._id) === channelId : "User not loaded"
    );
    console.log("Subscription loading:", subscriptionLoading);
    console.log("=================================");
  }, [video, channelId, validChannelId, user?._id, subscriptionLoading]);

  // Reset likes when video changes
  useEffect(() => {
    setlikes(video.Like || 0);
    setDislikes(video.Dislike || 0);
    setIsLiked(false);
    setIsDisliked(false);
  }, [video]);

  // Check subscription status
  useEffect(() => {
    let cancelled = false;

    const checkSubscription = async () => {
      if (!user?._id || !validChannelId) {
        setIsSubscribed(false);
        console.log("Subscription check skipped:", {
          uploader: video?.uploader,
          channelId,
          validChannelId,
        });
        return;
      }

      if (String(user._id) === channelId) {
        setIsSubscribed(false);
        return;
      }

      try {
        console.log("Checking subscription for:", channelId);

        const res = await axiosInstance.get(
          `/subscription/status/${channelId}`
        );

        if (!cancelled) {
          setIsSubscribed(Boolean(res.data.isSubscribed));
        }
      } catch (error: any) {
        console.error("Subscription status error:", error);
        console.log("Status backend response:", error.response?.data);
      }
    };

    checkSubscription();

    return () => {
      cancelled = true;
    };
  }, [user?._id, channelId, validChannelId]);

  // Subscribe / Unsubscribe
  const handleSubscribe = async () => {
    if (!user) {
      alert("Please login first.");
      return;
    }

    if (!validChannelId) {
      alert("Channel information is invalid. Please try again.");
      console.log("Invalid uploader:", video?.uploader);
      console.log("Channel ID:", channelId);
      return;
    }

    if (String(user._id) === channelId) {
      alert("You cannot subscribe to your own channel.");
      return;
    }

    if (subscriptionLoading) return;

    setSubscriptionLoading(true);

    try {
      if (isSubscribed) {
        await axiosInstance.delete(
          `/subscription/unsubscribe/${channelId}`
        );

        setIsSubscribed(false);
        alert("Unsubscribed successfully.");
      } else {
        await axiosInstance.post(
          `/subscription/subscribe/${channelId}`
        );

        setIsSubscribed(true);
        alert("Subscribed successfully!");
      }
    } catch (error: any) {
      console.error("Subscription error:", error);
      console.log("Backend response:", error.response?.data);

      alert(
        error.response?.data?.message ||
          "Unable to update subscription. Please try again."
      );
    } finally {
      setSubscriptionLoading(false);
    }
  };

  // Add video to history
  useEffect(() => {
    const handleviews = async () => {
      if (user) {
        try {
          await axiosInstance.post(`/history/${video._id}`, {
            userId: user?._id,
          });
        } catch (error) {
          console.log(error);
        }
      } else {
        try {
          await axiosInstance.post(`/history/views/${video?._id}`);
        } catch (error) {
          console.log(error);
        }
      }
    };

    if (video?._id) handleviews();
  }, [user, video?._id]);

  // Like video
  const handleLike = async () => {
    if (!user) return;

    try {
      const res = await axiosInstance.post(`/like/${video._id}`, {
        userId: user?._id,
      });

      if (res.data.liked) {
        if (isLiked) {
          setlikes((prev: number) => prev - 1);
          setIsLiked(false);
        } else {
          setlikes((prev: number) => prev + 1);
          setIsLiked(true);

          if (isDisliked) {
            setDislikes((prev: number) => prev - 1);
            setIsDisliked(false);
          }
        }
      }
    } catch (error) {
      console.log(error);
    }
  };

  // Watch later
  const handleWatchLater = async () => {
    if (!user) {
      alert("Please login first.");
      return;
    }

    try {
      const res = await axiosInstance.post(`/watch/${video._id}`, {
        userId: user?._id,
      });

      if (res.data.watchlater) {
        setIsWatchLater(!isWatchLater);
      } else {
        setIsWatchLater(false);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // Dislike video
  const handleDislike = async () => {
    if (!user) return;

    try {
      const res = await axiosInstance.post(`/like/${video._id}`, {
        userId: user?._id,
      });

      if (!res.data.liked) {
        if (isDisliked) {
          setDislikes((prev: number) => prev - 1);
          setIsDisliked(false);
        } else {
          setDislikes((prev: number) => prev + 1);
          setIsDisliked(true);

          if (isLiked) {
            setlikes((prev: number) => prev - 1);
            setIsLiked(false);
          }
        }
      }
    } catch (error) {
      console.log(error);
    }
  };

  // Share video using the public deployed URL
  const handleShare = async () => {
    if (!video?._id) {
      alert("Video link is unavailable.");
      return;
    }

    const videoTitle = video?.videotitle || "YourTube video";

    const videoUrl =
      `https://yourtube-tawny.vercel.app/watch/${video._id}`;

    // Include the URL directly in the text so messaging apps
    // such as WhatsApp can recognize it as a clickable link.
    const shareText =
      `Watch "${videoTitle}" on YourTube!\n${videoUrl}`;

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: videoTitle,
          text: shareText,
        });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      console.error("Native share error:", error);
    }

    // Desktop fallback: copy the complete message
    try {
      await navigator.clipboard.writeText(shareText);
      alert("Share message copied successfully!");
    } catch (error) {
      console.error("Clipboard error:", error);
      window.prompt("Copy this share message:", shareText);
    }
  };

  // Download video
  const handleDownload = async () => {
    if (!user) {
      alert("Please login to download videos.");
      return;
    }

    try {
      const response = await axiosInstance.get(
        `/video/download/${video._id}`,
        {
          responseType: "blob",
          validateStatus: (status: number) => status < 500,
        }
      );

      if (response.status !== 200) {
        let message = "Download failed. Please try again.";

        try {
          const errorText = await response.data.text();
          const errorData = JSON.parse(errorText);
          message = errorData.message || message;
        } catch {
          // Keep default message
        }

        alert(message);

        if (response.status === 403) {
          window.location.href = "/plans";
        }

        return;
      }

      const blob = new Blob([response.data], {
        type: video.filetype || "video/mp4",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = video.filename || "video.mp4";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      console.error("Download error:", error);
      alert("Download failed. Please try again.");
    }
  };

  const isOwnChannel =
    user?._id && validChannelId
      ? String(user._id) === channelId
      : false;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{video.videotitle}</h1>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0 flex-wrap">
          <Avatar className="w-10 h-10">
            <AvatarFallback>
              {video.videochanel?.[0]}
            </AvatarFallback>
          </Avatar>

          <div>
            <h3 className="font-medium">{video.videochanel}</h3>
            <p className="text-sm text-gray-600">
              1.2M subscribers
            </p>
          </div>

          {!isOwnChannel && (
            <Button
              className="ml-4"
              onClick={handleSubscribe}
              disabled={subscriptionLoading || !validChannelId}
              variant={isSubscribed ? "outline" : "default"}
            >
              {subscriptionLoading
                ? "Please wait..."
                : isSubscribed
                ? "Subscribed"
                : "Subscribe"}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center bg-gray-100 rounded-full">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-l-full"
              onClick={handleLike}
            >
              <ThumbsUp
                className={`w-5 h-5 mr-2 ${
                  isLiked ? "fill-black text-black" : ""
                }`}
              />
              {likes.toLocaleString()}
            </Button>

            <div className="w-px h-6 bg-gray-300" />

            <Button
              variant="ghost"
              size="sm"
              className="rounded-r-full"
              onClick={handleDislike}
            >
              <ThumbsDown
                className={`w-5 h-5 mr-2 ${
                  isDisliked ? "fill-black text-black" : ""
                }`}
              />
              {dislikes.toLocaleString()}
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className={`bg-gray-100 rounded-full ${
              isWatchLater ? "text-primary" : ""
            }`}
            onClick={handleWatchLater}
          >
            <Clock className="w-5 h-5 mr-2" />
            {isWatchLater ? "Saved" : "Watch Later"}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="bg-gray-100 rounded-full"
            onClick={handleShare}
          >
            <Share className="w-5 h-5 mr-2" />
            Share
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="bg-gray-100 rounded-full"
            onClick={handleDownload}
          >
            <Download className="w-5 h-5 mr-2" />
            Download
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="bg-gray-100 rounded-full"
          >
            <MoreHorizontal className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <div className="bg-gray-100 rounded-lg p-4">
        <div className="flex gap-4 text-sm font-medium mb-2">
          <span>{(video.views || 0).toLocaleString()} views</span>
          <span>
            {video.createdAt
              ? `${formatDistanceToNow(new Date(video.createdAt))} ago`
              : ""}
          </span>
        </div>

        <div
          className={`text-sm ${
            showFullDescription ? "" : "line-clamp-3"
          }`}
        >
          <p>
            {video.description ||
              "No description available for this video."}
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="mt-2 p-0 h-auto font-medium"
          onClick={() =>
            setShowFullDescription(!showFullDescription)
          }
        >
          {showFullDescription ? "Show less" : "Show more"}
        </Button>
      </div>
    </div>
  );
};

export default VideoInfo;
