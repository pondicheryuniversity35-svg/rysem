import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        toast.success("Back online", {
          description: "Your connection has been restored.",
          duration: 4000,
        });
      }
    }

    function handleOffline() {
      setIsOnline(false);
      wasOfflineRef.current = true;
      toast.warning("You're offline", {
        description:
          "You are offline. File processing still works, but syncing requires a connection.",
        duration: 5000,
      });
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline };
}
