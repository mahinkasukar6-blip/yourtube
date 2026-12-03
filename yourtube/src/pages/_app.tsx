
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { UserProvider } from "../lib/AuthContext";
import { useState } from "react";
import Head from "next/head";

import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { Toaster } from "@/components/ui/sonner";

export default function App({ Component, pageProps }: AppProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <UserProvider>
      <div className="min-h-screen bg-white text-black">
        <Head>
          <title>Your-Tube Clone</title>
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
          />
        </Head>

        <Header
          onMenuClick={() => setSidebarOpen(true)}
        />

        <Toaster />

        <div className="flex min-w-0">
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />

          <main className="flex-1 min-w-0 w-full">
            <Component {...pageProps} />
          </main>
        </div>
      </div>
    </UserProvider>
  );
}
