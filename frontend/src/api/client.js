import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
});

// Attach JWT to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("set_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on expired/invalid tokens (except on auth endpoints themselves)
client.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.includes("/auth/")) {
      localStorage.removeItem("set_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/** Human-readable message from an Axios/FastAPI error. */
export const getErrorMessage = (error) => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail[0]?.msg ?? "Invalid input";
  return error?.message ?? "Something went wrong";
};

export default client;
