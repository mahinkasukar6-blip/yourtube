
import { useEffect, useState } from "react";
import Videocard from "./videocard";
import axiosInstance from "@/lib/axiosinstance";

interface Video {
  _id: string;
  [key: string]: any;
}

const Videogrid = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await axiosInstance.get("/video/getall");

        const data = response.data;
        const videoList = Array.isArray(data)
          ? data
          : Array.isArray(data?.videos)
          ? data.videos
          : [];

        setVideos(videoList);
      } catch (error) {
        console.error("Error fetching videos:", error);
        setVideos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, []);

  if (loading) {
    return <div className="p-4">Loading videos...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {videos.length > 0 ? (
        videos.map((video: Video) => (
          <Videocard key={video._id} video={video} />
        ))
      ) : (
        <p className="p-4">No videos available.</p>
      )}
    </div>
  );
};

export default Videogrid;