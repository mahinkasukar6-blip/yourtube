
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MoreVertical, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

export default function HistoryContent() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useUser();

  useEffect(() => {
    if (user) {
      loadHistory();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadHistory = async () => {
    if (!user) return;

    try {
      const response = await axiosInstance.get(`/history/${user._id}`);
      setHistory(response.data);
    } catch (error) {
      console.error("Error loading history:", error);
    } finally {
      setLoading(false);
    }
  };

  const removeFromHistory = async (historyId: string) => {
    try {
      await axiosInstance.delete(`/history/${historyId}`);
      setHistory((previous) =>
        previous.filter((item) => item._id !== historyId)
      );
    } catch (error) {
      console.error("Error removing history:", error);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <Clock className="w-16 h-16 mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Watch history</h2>
        <p className="text-gray-600">Sign in to see your watch history.</p>
      </div>
    );
  }

  if (loading) return <div>Loading history...</div>;

  if (history.length === 0) {
    return (
      <div className="text-center py-12">
        <Clock className="w-16 h-16 mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-semibold mb-2">No watch history yet</h2>
        <p className="text-gray-600">Videos you watch will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">{history.length} videos</p>

      {history.map((item) => {
        const video = item.videoid;
        if (!video) return null;

        const videoPath = video.filepath?.replace(/\\/g, "/").trim() || "";

        const videoUrl = !videoPath
          ? ""
          : /^https?:\/\//i.test(videoPath)
            ? videoPath
            : `${BACKEND_URL}/${videoPath.replace(/^\/+/, "")}`;

        return (
          <div key={item._id} className="flex gap-4 group">
            <Link href={`/watch/${video._id}`} className="flex-shrink-0">
              <div className="relative w-40 aspect-video bg-gray-100 rounded overflow-hidden">
                <video
                  src={videoUrl}
                  className="w-full h-full object-cover"
                  preload="metadata"
                />
              </div>
            </Link>

            <div className="flex-1 min-w-0">
              <Link href={`/watch/${video._id}`}>
                <h3 className="font-medium text-sm line-clamp-2 hover:text-blue-600 mb-1">
                  {video.videotitle}
                </h3>
              </Link>

              <p className="text-sm text-gray-600">{video.videochanel}</p>

              <p className="text-sm text-gray-600">
                {video.views?.toLocaleString() || 0} views
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Watched {formatDistanceToNow(new Date(item.createdAt))} ago
              </p>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => removeFromHistory(item._id)}>
                  <X className="w-4 h-4 mr-2" />
                  Remove from history
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      })}
    </div>
  );
}
