
import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface SearchResultProps {
  query: string;
}

interface Video {
  _id: string;
  videotitle: string;
  filepath: string;
  videochanel: string;
  views?: number;
  createdAt?: string;
  uploader?: {
    _id: string;
    name?: string;
    image?: string;
  } | string;
}

const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const SearchResult: React.FC<SearchResultProps> = ({ query }) => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchVideos = async () => {
      try {
        setLoading(true);

        const response = await axios.get(
          `${BACKEND_URL}/video/getall`
        );

        const allVideos: Video[] = Array.isArray(response.data)
          ? response.data
          : [];

        const searchQuery = query.trim().toLowerCase();

        const results = allVideos.filter((video) => {
          return (
            video.videotitle?.toLowerCase().includes(searchQuery) ||
            video.videochanel?.toLowerCase().includes(searchQuery)
          );
        });

        if (active) {
          setVideos(results);
        }
      } catch (error) {
        console.error("Search videos error:", error);

        if (active) {
          setVideos([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchVideos();

    return () => {
      active = false;
    };
  }, [query]);

  if (!query.trim()) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">
          Enter a search term to find videos and channels.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Searching videos...</p>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2">
          No results found
        </h2>
        <p className="text-gray-600">
          Try different keywords or remove search filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {videos.map((video) => {
        const uploaderName =
          typeof video.uploader === "object"
            ? video.uploader?.name || video.videochanel
            : video.videochanel;

        const uploaderId =
          typeof video.uploader === "object"
            ? video.uploader?._id
            : video.uploader;

        const avatarImage =
          typeof video.uploader === "object"
            ? video.uploader?.image
            : undefined;

        const videoPath =
          video.filepath?.replace(/\\/g, "/").trim() || "";

        const uploadsIndex = videoPath.toLowerCase().indexOf("uploads/");

        const cleanPath =
          uploadsIndex >= 0
            ? videoPath.slice(uploadsIndex)
            : videoPath.replace(/^\/+/, "");

        const videoUrl = /^https?:\/\//i.test(videoPath)
          ? videoPath
          : `${BACKEND_URL}/${cleanPath
              .split("/")
              .filter(Boolean)
              .map(encodeURIComponent)
              .join("/")}`;

        return (
          <div key={video._id} className="flex gap-4 group">
            <Link
              href={`/watch/${video._id}`}
              className="flex-shrink-0"
            >
              <div className="relative w-80 aspect-video bg-gray-100 rounded-lg overflow-hidden">
                <video
                  src={videoUrl}
                  preload="metadata"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>
            </Link>

            <div className="flex-1 min-w-0 py-1">
              <Link href={`/watch/${video._id}`}>
                <h3 className="font-medium text-lg line-clamp-2 group-hover:text-blue-600 mb-2">
                  {video.videotitle}
                </h3>
              </Link>

              <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                <span>
                  {(video.views || 0).toLocaleString()} views
                </span>
                <span>•</span>
                <span>
                  {video.createdAt
                    ? `${formatDistanceToNow(new Date(video.createdAt))} ago`
                    : "Recently uploaded"}
                </span>
              </div>

              <Link
                href={`/channel/${uploaderId || ""}`}
                className="flex items-center gap-2 mb-2 hover:text-blue-600"
              >
                <Avatar className="w-6 h-6">
                  <AvatarImage src={avatarImage || ""} />
                  <AvatarFallback className="text-xs">
                    {video.videochanel?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>

                <span className="text-sm text-gray-600">
                  {uploaderName}
                </span>
              </Link>

              <p className="text-sm text-gray-700 line-clamp-2">
                {video.videochanel}
              </p>
            </div>
          </div>
        );
      })}

      <div className="text-center py-8">
        <p className="text-gray-600">
          Showing {videos.length} results for "{query}"
        </p>
      </div>
    </div>
  );
};

export default SearchResult;
