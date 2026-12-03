"use client";

import React, { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosinstance";
import Videocard from "@/components/videocard";

interface Channel {
  _id: string;
  name?: string;
  channelname?: string;
}

interface Video {
  _id: string;
  uploader?: string | { _id: string };
  [key: string]: any;
}

const Subscriptions = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSubscribedVideos = async () => {
      try {
        setLoading(true);
        setError("");

        // Get subscribed channels
        const channelsResponse = await axiosInstance.get(
          "/subscription/my-channels"
        );

        const channels: Channel[] = Array.isArray(channelsResponse.data)
          ? channelsResponse.data
          : [];

        if (channels.length === 0) {
          setVideos([]);
          return;
        }

        // Get all videos
        const videosResponse = await axiosInstance.get("/video/getall");

        const allVideos: Video[] = Array.isArray(videosResponse.data)
          ? videosResponse.data
          : videosResponse.data?.videos || [];

        // Get videos uploaded by subscribed channels
        const channelIds = new Set(
          channels.map((channel) => channel._id.toString())
        );

        const subscribedVideos = allVideos.filter((video) => {
          const uploaderId =
            typeof video.uploader === "object"
              ? video.uploader?._id
              : video.uploader;

          return uploaderId && channelIds.has(uploaderId.toString());
        });

        setVideos(subscribedVideos);
      } catch (err) {
        console.error("Error fetching subscribed videos:", err);
        setError("Unable to load your subscriptions. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchSubscribedVideos();
  }, []);

  if (loading) {
    return <div className="p-6">Loading subscriptions...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Subscriptions</h1>

      {error ? (
        <p className="text-red-500">{error}</p>
      ) : videos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {videos.map((video) => (
            <Videocard key={video._id} video={video} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <h2 className="text-lg font-semibold mb-2">
            No videos yet
          </h2>
          <p className="text-gray-500">
            Videos from channels you subscribe to will appear here.
          </p>
        </div>
      )}
    </div>
  );
};

export default Subscriptions;