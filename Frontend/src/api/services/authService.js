import api, { setAccessToken } from "../axios";

const authService = {
  login: async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    if (data.accessToken) setAccessToken(data.accessToken);
    return data;
  },

  register: async (userData) => {
    const { data } = await api.post("/auth/register", userData);
    return data;
  },

  logout: async () => {
    await api.post("/auth/logout");
    setAccessToken(null);
  },

  getCurrentUser: async () => {
    const { data } = await api.get("/auth/me");
    return data;
  },

  refreshToken: async () => {
    const { data } = await api.post("/auth/refresh");
    if (data.accessToken) setAccessToken(data.accessToken);
    return data;
  },

  getSessions: async () => {
    const { data } = await api.get("/auth/sessions");
    return data;
  }
};

export default authService;
