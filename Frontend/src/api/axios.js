import axios from "axios";
import { toast } from "sonner";

const baseURL = import.meta.env.VITE_API_URL 
  ? `${import.meta.env.VITE_API_URL}/api`
  : "http://localhost:5000/api";

// Create instance
export const api = axios.create({
  baseURL,
  withCredentials: true, // Send httpOnly cookies
  headers: {
    "Content-Type": "application/json",
  },
});

// Variable to hold the access token in memory
let accessToken = null;

// Function to set the token from outside
export const setAccessToken = (token) => {
  accessToken = token;
};

// Function to get the token directly
export const getAccessToken = () => {
  return accessToken;
};

// Request interceptor
api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized
    if (
      error.response?.status === 401 && 
      !originalRequest._retry && 
      !originalRequest.url?.includes("/auth/refresh") &&
      !originalRequest.url?.includes("/auth/login")
    ) {
      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = "Bearer " + token;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${baseURL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        accessToken = data.accessToken;
        
        window.dispatchEvent(
          new CustomEvent("auth:token-refreshed", { detail: { accessToken } })
        );

        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        accessToken = null;
        window.dispatchEvent(new Event("auth:unauthorized"));
        
        if (refreshError.response?.status === 403 && refreshError.response?.data?.message?.toLowerCase().includes("suspend")) {
          sessionStorage.setItem("suspension_error", refreshError.response.data.message || "Your account has been suspended by an administrator.");
        }
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Handle Blocked/Suspended User
    if (error.response?.status === 403 && error.response?.data?.message?.toLowerCase().includes("suspended")) {
      sessionStorage.setItem("suspension_error", error.response.data.message || "Your account has been suspended by an administrator.");
      accessToken = null;
      window.dispatchEvent(new Event("auth:unauthorized"));
      return Promise.reject(error);
    }

    // Global Error Notifications
    const isSilent = originalRequest.headers?.["x-silent-error"];
    
    if (!isSilent) {
      const message = error.response?.data?.message || error.message || "An unexpected error occurred.";
      const isAuthCheck = originalRequest.url?.includes("/auth/me") || originalRequest.url?.includes("/auth/refresh");
      
      if (error.response?.status !== 401 && !isAuthCheck) {
        toast.error(message, {
          description: "Infrastructure request failed.",
        });
      }
    }

    return Promise.reject(error);
  }
);

export default api;