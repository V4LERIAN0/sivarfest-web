"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const standingsChannel = "liftmas-publication";

export function LiveStandings() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const channel =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel(standingsChannel)
        : null;
    channel?.addEventListener("message", refresh);
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      channel?.close();
    };
  }, [router]);
  return null;
}
