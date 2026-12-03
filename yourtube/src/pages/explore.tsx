import React from "react";
import Videogrid from "@/components/Videogrid";

const Explore = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2">Explore</h1>

      <p className="text-gray-500 mb-6">
        Discover videos uploaded by creators on YourTube.
      </p>

      <Videogrid />
    </div>
  );
};

export default Explore;