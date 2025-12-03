// src/utils/api.js
import axios from "axios";

const API_ROOT =  "http://localhost:8080";
// axios base points to /api since your controllers are under /api/*
const BASE = `${API_ROOT}/api`;

const api = axios.create({
    baseURL: BASE,
    headers: { "Content-Type": "application/json" },
    withCredentials: true
});

const getStoredUser = () => {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

api.interceptors.request.use(
    (config) => {
        const stored = getStoredUser();
        if (stored?.accessToken) {
            config.headers = config.headers || {};
            config.headers["Authorization"] = `Bearer ${stored.accessToken}`;
        }
        return config;
    },
    (err) => Promise.reject(err)
);

api.interceptors.response.use(
    (resp) => resp,
    async (error) => {
        const original = error.config;
        if (!original) return Promise.reject(error);

        // avoid infinite loop and refresh only once per request
        if (error.response?.status === 401 && !original._retry) {
            original._retry = true;
            const stored = getStoredUser();

            if (!stored?.refreshToken) {
                console.warn("No refresh token present — forcing logout.");
                localStorage.clear();
                window.location.href = "/login";
                return Promise.reject(error);
            }

            try {
                // refresh endpoint path: <API_ROOT>/api/auth/refresh
                const refreshUrl = `${BASE}/auth/refresh`;
                console.info("api interceptor: attempting token refresh ->", refreshUrl);

                const refreshRes = await axios.post(
                    refreshUrl,
                    { refreshToken: stored.refreshToken },
                    { withCredentials: true }
                );

                console.info("api interceptor: refresh response", refreshRes.status, refreshRes.data);

                const newAccessToken = refreshRes.data?.accessToken;
                const newRefreshToken = refreshRes.data?.refreshToken ?? stored.refreshToken;

                if (!newAccessToken) {
                    throw new Error("No access token returned by refresh endpoint");
                }

                const updated = {
                    ...stored,
                    accessToken: newAccessToken,
                    refreshToken: newRefreshToken,
                    userId: refreshRes.data?.id ?? stored.userId,
                    username: refreshRes.data?.username ?? stored.username,
                    role: refreshRes.data?.role ?? stored.role
                };

                // persist tokens in localStorage
                try {
                    localStorage.setItem("user", JSON.stringify(updated));
                    localStorage.setItem("accessToken", newAccessToken);
                    localStorage.setItem("refreshToken", newRefreshToken);
                } catch (e) {
                    console.warn("Failed to write tokens to localStorage:", e);
                }

                // notify React app (AuthContext) so it can update its in-memory state
                try {
                    window.dispatchEvent(new CustomEvent("auth:token_refreshed", {
                        detail: { accessToken: newAccessToken, refreshToken: newRefreshToken, user: updated }
                    }));
                } catch (evErr) {
                    console.warn("Could not dispatch auth:token_refreshed event", evErr);
                }

                // retry original request with new token
                original.headers = original.headers || {};
                original.headers["Authorization"] = `Bearer ${newAccessToken}`;
                return api(original);
            } catch (refreshErr) {
                console.error("api interceptor: refresh failed", refreshErr?.response?.status, refreshErr?.response?.data || refreshErr.message);
                localStorage.clear();
                window.location.href = "/login";
                return Promise.reject(refreshErr);
            }
        }

        return Promise.reject(error);
    }
);

export default api;