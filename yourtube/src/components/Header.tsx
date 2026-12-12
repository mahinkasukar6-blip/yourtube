
import { Mic, Search, User, VideoIcon, Menu } from "lucide-react";
import React, { useRef, useState } from "react";
import { Button } from "./ui/button";
import Link from "next/link";
import { Input } from "./ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import Channeldialogue from "./channeldialogue";
import { useRouter } from "next/router";
import { useUser } from "@/lib/AuthContext";

interface HeaderProps {
  onMenuClick: () => void;
}

interface VoiceRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoiceRecognitionConstructor = new () => VoiceRecognition;

type VoiceRecognitionWindow = Window & {
  SpeechRecognition?: VoiceRecognitionConstructor;
  webkitSpeechRecognition?: VoiceRecognitionConstructor;
};

const Header = ({ onMenuClick }: HeaderProps) => {
  const userContext: any = useUser();
  const user = userContext.user;
  const logout = userContext.logout;
  const handlegooglesignin = userContext.handlegooglesignin;

  const [searchQuery, setSearchQuery] = useState("");
  const [isdialogeopen, setisdialogeopen] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef<VoiceRecognition | null>(null);
  const router = useRouter();

  // Normal search
  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Voice search
  const handleVoiceSearch = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const speechWindow = window as VoiceRecognitionWindow;

    const SpeechRecognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Voice search is not supported in this browser. Please use Chrome or Edge."
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim();

        if (transcript) {
          setSearchQuery(transcript);
          router.push(`/search?q=${encodeURIComponent(transcript)}`);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        recognitionRef.current = null;

        if (event.error === "not-allowed") {
          alert(
            "Microphone permission denied. Please allow microphone access in your browser."
          );
        } else if (event.error !== "no-speech") {
          alert("Voice search failed. Please try again.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch (error) {
      console.error("Voice search error:", error);
      setIsListening(false);
      recognitionRef.current = null;
      alert("Unable to start voice search. Please try again.");
    }
  };

  // Start a video meeting
  const handleMeet = () => {
    const roomID =
      "youtube-" + Math.random().toString(36).slice(2, 10);

    router.push(`/meeting?roomID=${roomID}`);
  };

  return (
    <header className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2 bg-white border-b w-full">

      {/* Logo and mobile menu */}
      <div className="flex items-center gap-2 shrink-0 order-1">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onMenuClick}
          aria-label="Open sidebar"
        >
          <Menu className="w-6 h-6" />
        </Button>

        <Link href="/" className="flex items-center gap-1">
          <div className="bg-red-600 p-1 rounded">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </div>
          <span className="text-xl font-medium">YourTube</span>
          <span className="text-xs text-gray-400 ml-1">IN</span>
        </Link>
      </div>

      {/* Search and microphone */}
      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 w-full min-w-0 order-3 sm:order-2 sm:flex-1 sm:mx-4"
      >
        <div className="flex flex-1 min-w-0">
          <Input
            type="search"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-l-full border-r-0 focus-visible:ring-0"
          />

          <Button
            type="submit"
            aria-label="Search"
            className="rounded-r-full px-4 sm:px-6 bg-gray-50 hover:bg-gray-100 text-gray-600 border border-l-0"
          >
            <Search className="w-5 h-5" />
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={`rounded-full shrink-0 ${
            isListening ? "bg-red-100 text-red-600" : ""
          }`}
          aria-label={isListening ? "Stop voice search" : "Voice search"}
          aria-pressed={isListening}
          title={isListening ? "Listening..." : "Voice search"}
          onClick={handleVoiceSearch}
        >
          <Mic className="w-5 h-5" />
        </Button>
      </form>

      {/* Meeting and profile */}
      <div className="flex items-center gap-1 shrink-0 ml-auto order-2 sm:order-3">
        {user ? (
          <>
            {/* Video meeting */}
            <Button
              variant="ghost"
              size="icon"
              title="Create a video meeting"
              aria-label="Create a video meeting"
              onClick={handleMeet}
            >
              <VideoIcon className="w-6 h-6" />
            </Button>

            {/* Profile menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                  aria-label="Open profile menu"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image} />
                    <AvatarFallback>
                      {user.name?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-56"
                align="end"
                forceMount
              >
                {user?.channelname ? (
                  <DropdownMenuItem asChild>
                    <Link href={`/channel/${user?._id}`}>
                      Your channel
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <div className="px-2 py-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => setisdialogeopen(true)}
                    >
                      Create Channel
                    </Button>
                  </div>
                )}

                <DropdownMenuItem asChild>
                  <Link href="/history">History</Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link href="/liked">Liked videos</Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link href="/watch-later">Watch later</Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={logout}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Button
            className="flex items-center gap-2"
            onClick={handlegooglesignin}
          >
            <User className="w-4 h-4" />
            <span>Sign in</span>
          </Button>
        )}
      </div>

      <Channeldialogue
        isopen={isdialogeopen}
        onclose={() => setisdialogeopen(false)}
        mode="create"
      />
    </header>
  );
};

export default Header;
