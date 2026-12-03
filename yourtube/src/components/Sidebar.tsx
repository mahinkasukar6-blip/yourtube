import {
  Home,
  Compass,
  PlaySquare,
  Clock,
  ThumbsUp,
  History,
  User,
  Crown,
  Download,
  X,
} from "lucide-react";

import Link from "next/link";
import React, { useState } from "react";
import { Button } from "./ui/button";
import Channeldialogue from "./channeldialogue";
import { useUser } from "@/lib/AuthContext";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const { user } = useUser() as any;

  const [isdialogeopen, setisdialogeopen] = useState(false);

  const closeSidebar = () => {
    onClose();
  };

  return (
    <>
      {/* Mobile background overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 top-14 z-40 bg-black/40 md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-14 bottom-0 z-50
          w-64 bg-white border-r p-2 overflow-y-auto
          transition-transform duration-200 ease-in-out
          md:static md:top-0 md:z-auto md:translate-x-0
          md:min-h-screen md:shrink-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Mobile close button */}
        <div className="flex justify-end md:hidden mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <nav className="space-y-1">
          <Link href="/" onClick={closeSidebar}>
            <Button variant="ghost" className="w-full justify-start">
              <Home className="w-5 h-5 mr-3" />
              Home
            </Button>
          </Link>

          <Link href="/explore" onClick={closeSidebar}>
            <Button variant="ghost" className="w-full justify-start">
              <Compass className="w-5 h-5 mr-3" />
              Explore
            </Button>
          </Link>

          <Link href="/subscriptions" onClick={closeSidebar}>
            <Button variant="ghost" className="w-full justify-start">
              <PlaySquare className="w-5 h-5 mr-3" />
              Subscriptions
            </Button>
          </Link>

          {user && (
            <>
              <div className="border-t pt-2 mt-2">
                <Link href="/history" onClick={closeSidebar}>
                  <Button variant="ghost" className="w-full justify-start">
                    <History className="w-5 h-5 mr-3" />
                    History
                  </Button>
                </Link>

                <Link href="/liked" onClick={closeSidebar}>
                  <Button variant="ghost" className="w-full justify-start">
                    <ThumbsUp className="w-5 h-5 mr-3" />
                    Liked videos
                  </Button>
                </Link>

                <Link href="/watch-later" onClick={closeSidebar}>
                  <Button variant="ghost" className="w-full justify-start">
                    <Clock className="w-5 h-5 mr-3" />
                    Watch later
                  </Button>
                </Link>

                <Link href="/downloadhistory" onClick={closeSidebar}>
                  <Button variant="ghost" className="w-full justify-start">
                    <Download className="w-5 h-5 mr-3" />
                    Download History
                  </Button>
                </Link>

                {user?.channelname ? (
                  <Link
                    href={`/channel/${user._id || user.id}`}
                    onClick={closeSidebar}
                  >
                    <Button variant="ghost" className="w-full justify-start">
                      <User className="w-5 h-5 mr-3" />
                      Your channel
                    </Button>
                  </Link>
                ) : (
                  <div className="px-2 py-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        closeSidebar();
                        setisdialogeopen(true);
                      }}
                    >
                      Create Channel
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Upgrade Plan */}
          <div className="border-t pt-2 mt-3">
            <Link href="/plans" onClick={closeSidebar}>
              <Button
                variant="ghost"
                className="w-full justify-start text-amber-600 hover:text-amber-700"
              >
                <Crown className="w-5 h-5 mr-3" />
                Upgrade Plan
              </Button>
            </Link>
          </div>
        </nav>
      </aside>

      <Channeldialogue
        isopen={isdialogeopen}
        onclose={() => setisdialogeopen(false)}
        mode="create"
      />
    </>
  );
};

export default Sidebar;