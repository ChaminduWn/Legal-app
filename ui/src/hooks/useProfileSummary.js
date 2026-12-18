import { useCallback, useEffect, useState } from "react";
import { getSession } from "../api/auth.js";
import { getJson } from "../api/client.js";

export const PROFILE_UPDATED_EVENT = "neethi:profile-updated";

export function notifyProfileUpdated() {
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

export default function useProfileSummary() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profilePicture, setProfilePicture] = useState("");

  const load = useCallback(async () => {
    try {
      const session = await getSession();
      const current = session?.account || null;
      setAccount(current);
      if (!current) {
        setProfilePicture("");
        setLoading(false);
        return;
      }
      try {
        const profile = await getJson("/api/auth/profile");
        const url = profile.profile_picture;
        setProfilePicture(url ? `${url}${url.includes("?") ? "&" : "?"}v=${Date.now()}` : "");
      } catch {
        setProfilePicture("");
      }
      setLoading(false);
    } catch {
      setAccount(null);
      setProfilePicture("");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(PROFILE_UPDATED_EVENT, load);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, load);
  }, [load]);

  return { account, profilePicture, loading };
}
