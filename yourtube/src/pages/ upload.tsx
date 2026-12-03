
import { useState } from "react";
import axiosInstance from "@/lib/axiosinstance";

export default function UploadPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [channel, setChannel] = useState("");
  const [uploader, setUploader] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!file || !title || !channel) {
      setMessage("Please complete all required fields.");
      return;
    }

    const formData = new FormData();
    formData.append("videotitle", title);
    formData.append("description", description);
    formData.append("videochanel", channel);
    formData.append("uploader", uploader);
    formData.append("file", file);

    try {
      setLoading(true);
      setMessage("");

      await axiosInstance.post("/video/upload", formData);

      setMessage("Video uploaded successfully!");
      setTitle("");
      setDescription("");
      setChannel("");
      setUploader("");
      setFile(null);

      const fileInput = document.getElementById(
        "videoFile"
      ) as HTMLInputElement;

      if (fileInput) fileInput.value = "";
    } catch (error: any) {
      console.error("Upload error:", error);
      setMessage(
        error.response?.data?.message || "Video upload failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-xl mx-auto space-y-5">
        <h1 className="text-3xl font-bold">Upload Video</h1>

        <form onSubmit={handleUpload} className="space-y-4">
          <input
            className="w-full border rounded-lg p-3"
            placeholder="Video title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <textarea
            className="w-full border rounded-lg p-3 min-h-32 resize-y"
            placeholder="Write a description for your video..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <input
            className="w-full border rounded-lg p-3"
            placeholder="Channel name"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            required
          />

          <input
            className="w-full border rounded-lg p-3"
            placeholder="Uploader ID"
            value={uploader}
            onChange={(e) => setUploader(e.target.value)}
          />

          <input
            id="videoFile"
            className="w-full border rounded-lg p-3"
            type="file"
            accept="video/mp4"
            onChange={(e) =>
              setFile(e.target.files?.[0] || null)
            }
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white rounded-lg p-3 disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload Video"}
          </button>
        </form>

        {message && <p>{message}</p>}
      </div>
    </main>
  );
}
