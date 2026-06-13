import { useState, useEffect, useCallback } from "react";
import axios from "axios";

// Access token NEVER localStorage — memory mein store karo
let accessToken = null;

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const setToken = (token) => { accessToken = token; };
  const getToken = () => accessToken;

  // Silent refresh on app load
  const silentRefresh = useCallback(async () => {
    try {
      const { data } = await axios.post("/api/auth/refresh", {}, { withCredentials: true });
      setToken(data.accessToken);
      // Decode user from token or fetch /me
      const { data: me } = await axios.get("/api/auth/me", {
        headers: { Authorization: `Bearer ${data.accessToken}` }
      });
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { silentRefresh(); }, []);

  return { user, loading, getToken, silentRefresh };
};