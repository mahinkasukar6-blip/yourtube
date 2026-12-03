
import { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

interface DownloadItem {
  _id: string;
  videoTitle: string;
  downloadedAt: string;
  subscriptionPlan: string;
  fileSize: number;
  status: "initiated" | "completed" | "failed";
}

export default function DownloadHistory() {
  const context = useUser() as unknown as { user: any };
const user = context.user;

  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDownloads = async () => {
      try {
        const response = await axiosInstance.get("/video/download-history");
        setDownloads(response.data);
      } catch (err) {
        console.error("Download history fetch error:", err);
        setError("Could not load download history.");
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDownloads();
    } else {
      setLoading(false);
    }
  }, [user]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <main className="flex-1 min-h-screen bg-white p-6 text-black">
      <h1 className="text-2xl font-bold mb-6">Download History</h1>

      {loading && <p>Loading download history...</p>}

      {!loading && error && <p className="text-red-500">{error}</p>}

      {!loading && !error && downloads.length === 0 && (
        <p className="text-gray-500">
          You haven't downloaded any videos yet.
        </p>
      )}

      {!loading && !error && downloads.length > 0 && (
        <div className="space-y-4">
          {downloads.map((item) => (
            <div
              key={item._id}
              className="border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <h2 className="font-semibold">{item.videoTitle}</h2>

                <p className="text-sm text-gray-500">
                  {new Date(item.downloadedAt).toLocaleString()}
                </p>

                <p className="text-sm text-gray-500">
                  Size: {formatFileSize(item.fileSize)}
                </p>

                <p className="text-sm text-gray-500">
                  Plan: {item.subscriptionPlan}
                </p>
              </div>

              <span
                className={`text-sm font-medium ${
                  item.status === "completed"
                    ? "text-green-600"
                    : item.status === "failed"
                    ? "text-red-600"
                    : "text-yellow-600"
                }`}
              >
                {item.status.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
