
import { useRouter } from "next/router";
import React, {
  ChangeEvent,
  FormEvent,
  useEffect,
  useState,
} from "react";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";

import axiosInstance from "@/lib/axiosinstance";
import { useUser } from "@/lib/AuthContext";

interface ChannelDialogueProps {
  isopen: boolean;
  onclose: () => void;
  channeldata?: {
    name?: string;
    description?: string;
  };
  mode: "create" | "edit";
}

const Channeldialogue = ({
  isopen,
  onclose,
  channeldata,
  mode,
}: ChannelDialogueProps) => {
  const { user, login } = useUser();
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const [isSubmitting, setisSubmitting] = useState(false);

  useEffect(() => {
    if (channeldata && mode === "edit") {
      setFormData({
        name: channeldata.name || "",
        description: channeldata.description || "",
      });
    } else {
      setFormData({
        name: user?.name || "",
        description: "",
      });
    }
  }, [channeldata, mode, user]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

 const handlesubmit = async (e: FormEvent) => {
  e.preventDefault();

  if (!user) {
    console.error("Please sign in first.");
    return;
  }

  try {
    setisSubmitting(true);

    const payload = {
      channelname: formData.name,
      description: formData.description,
    };

    const response = await axiosInstance.patch(
      `/user/update/${user._id}`,
      payload
    );

    login(response.data);
    await router.push(`/channel/${user._id}`);

    setFormData({
      name: "",
      description: "",
    });

    onclose();
  } catch (error) {
    console.error("Channel update failed:", error);
  } finally {
    setisSubmitting(false);
  }
};
  return (
    <Dialog open={isopen} onOpenChange={onclose}>
      <DialogContent className="sm:max-w-md md:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Create your channel"
              : "Edit your channel"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handlesubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Channel Name</Label>

            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter channel name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Channel Description</Label>

            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              placeholder="Tell viewers about your channel..."
            />
          </div>

          <DialogFooter className="flex justify-between sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={onclose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : mode === "create"
                ? "Create Channel"
                : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default Channeldialogue;
