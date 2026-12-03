
import Comments from "@/components/Comments";
import RelatedVideos from "@/components/RelatedVideos";
import VideoInfo from "@/components/VideoInfo";
import Videopplayer from "@/components/Videopplayer";
import axiosInstance from "@/lib/axiosinstance";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

export default function WatchPage() {
  const router = useRouter();
  const { id } = router.query;

  const [video, setVideo] = useState<any>(null);
  const [allVideos, setAllVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!router.isReady || typeof id !== "string") return;

    const fetchVideos = async () => {
      try {
        const res = await axiosInstance.get("/video/getall");
        const list = Array.isArray(res.data) ? res.data : [];

        setAllVideos(list);

        const selectedVideo = list.find(
          (vid: any) => vid._id === id
        );

        setVideo(selectedVideo || null);
      } catch (error) {
        console.error("Error fetching watch video:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [router.isReady, id]);

  // Autoplay next video
  const handleVideoEnded = () => {
    if (!autoplay || typeof id !== "string") return;

    const currentIndex = allVideos.findIndex(
      (vid: any) => vid._id === id
    );

    if (currentIndex === -1) return;

    const nextVideo = allVideos[currentIndex + 1];

    if (nextVideo?._id) {
      router.push(`/watch/${nextVideo._id}`);
    }
  };

  if (loading) {
    return <div className="p-4">Loading video...</div>;
  }

  if (!video) {
    return <div className="p-4">Video not found.</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main video section */}
          <div className="lg:col-span-2 space-y-4">

            {/* Autoplay toggle */}
            <div className="flex justify-end">
              <button
                onClick={() => setAutoplay((prev) => !prev)}
                className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold border border-gray-300 hover:bg-gray-100 transition"
              >
                Autoplay
                <span
                  className={`px-2 py-0.5 rounded-full text-xs ${
                    autoplay
                      ? "bg-blue-600 text-white"
                      : "bg-gray-300 text-gray-700"
                  }`}
                >
                  {autoplay ? "ON" : "OFF"}
                </span>
              </button>
            </div>

            <Videopplayer
              video={video}
              onVideoEnded={handleVideoEnded}
            />

            <VideoInfo video={video} />

            <Comments videoId={id} />
          </div>

          {/* Related videos */}
          <div className="space-y-4">
            <RelatedVideos videos={allVideos} />
          </div>
        </div>
      </div>
</div>
  );
}
