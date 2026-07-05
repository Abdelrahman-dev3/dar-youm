import axios from "axios";

const runtimeApiUrl = globalThis.window?.__DARYUM_CONFIG__?.API_URL;
const viteApiUrl = import.meta.env.VITE_API_URL;

function resolveApiUrl(url) {
  const normalizedUrl = (url || "/api").replace(/\/$/, "");

  if (!globalThis.window) {
    return normalizedUrl;
  }

  if (/^https?:\/\//i.test(normalizedUrl)) {
    const parsedUrl = new URL(normalizedUrl);
    const isSecurePage = globalThis.window.location.protocol === "https:";
    const isLocalAddress = ["localhost", "127.0.0.1"].includes(
      parsedUrl.hostname,
    );

    if (isSecurePage && parsedUrl.protocol === "http:" && !isLocalAddress) {
      parsedUrl.protocol = "https:";
    }

    return parsedUrl.toString().replace(/\/$/, "");
  }

  console.log("normalizedUrl: ", normalizedUrl);

  return normalizedUrl;
}

const apiUrl = resolveApiUrl(runtimeApiUrl || viteApiUrl || "/api");

const http = axios.create({
  baseURL: apiUrl.endsWith("/api") ? apiUrl : `${apiUrl}/api`,
  headers: {
    Accept: "application/json",
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("daryum_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("daryum_token");
      localStorage.removeItem("daryum_user");
    }

    return Promise.reject(error);
  },
);

export default http;
