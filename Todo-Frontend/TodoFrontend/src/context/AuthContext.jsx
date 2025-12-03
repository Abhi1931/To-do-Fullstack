// /src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { jwtDecode } from "jwt-decode";
import axios from "axios";

const API_ROOT = "http://localhost:8080";
const REFRESH_ENDPOINT = `${API_ROOT}/api/auth/refresh`;
const REFRESH_MARGIN_MS = 60 * 1000;

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true); // NEW: track initialization

    const refreshTimerRef = useRef(null);
    const isRefreshingRef = useRef(false);

    const readStoredUser = () => {
        try {
            const raw = localStorage.getItem("user");
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            console.error("Failed to parse stored user:", err);
            return null;
        }
    };

    const persistUser = (userObj) => {
        try {
            localStorage.setItem("user", JSON.stringify(userObj));
            if (userObj.accessToken) localStorage.setItem("accessToken", userObj.accessToken);
            if (userObj.refreshToken) localStorage.setItem("refreshToken", userObj.refreshToken);
        } catch (e) {
            console.error("Failed to persist user:", e);
        }
        setUser(userObj);
        setIsAuthenticated(Boolean(userObj?.accessToken));
    };

    const clearStoredUser = () => {
        try {
            localStorage.removeItem("user");
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
        } catch (e) {
            // ignore
        }
        setUser(null);
        setIsAuthenticated(false);
    };

    const clearScheduledRefresh = () => {
        if (refreshTimerRef.current) {
            clearTimeout(refreshTimerRef.current);
            refreshTimerRef.current = null;
        }
    };

    const scheduleRefresh = (accessToken) => {
        clearScheduledRefresh();
        if (!accessToken) return;

        let expMs = null;
        try {
            const decoded = jwtDecode(accessToken);
            if (decoded?.exp) expMs = decoded.exp * 1000;
        } catch (e) {
            console.warn("Failed to decode access token for scheduling refresh:", e);
        }

        if (!expMs) return;

        const now = Date.now();
        let msUntilRefresh = expMs - now - REFRESH_MARGIN_MS;
        if (msUntilRefresh <= 0) msUntilRefresh = 500;

        console.log(`Scheduling token refresh in ${Math.round(msUntilRefresh / 1000)}s`);

        refreshTimerRef.current = setTimeout(() => {
            refreshTokens().catch((err) => {
                console.error("Scheduled token refresh failed:", err);
                // Only logout if refresh token is also invalid
                logout();
            });
        }, msUntilRefresh);
    };

    const refreshTokens = async () => {
        // Prevent concurrent refresh attempts
        if (isRefreshingRef.current) {
            console.log("Refresh already in progress, waiting...");
            // Wait for the current refresh to complete
            return new Promise((resolve, reject) => {
                const checkInterval = setInterval(() => {
                    if (!isRefreshingRef.current) {
                        clearInterval(checkInterval);
                        const stored = readStoredUser();
                        if (stored?.accessToken) {
                            resolve(stored);
                        } else {
                            reject(new Error("Refresh completed but no valid token"));
                        }
                    }
                }, 100);

                // Timeout after 10 seconds
                setTimeout(() => {
                    clearInterval(checkInterval);
                    reject(new Error("Refresh timeout"));
                }, 10000);
            });
        }

        const stored = readStoredUser();
        if (!stored?.refreshToken) {
            throw new Error("No refresh token available");
        }

        isRefreshingRef.current = true;

        try {
            console.info("AuthContext: Refreshing tokens...");
            const res = await axios.post(
                REFRESH_ENDPOINT,
                { refreshToken: stored.refreshToken },
                {
                    withCredentials: true,
                    timeout: 10000 // 10 second timeout
                }
            );

            const data = res.data || {};
            const newAccessToken = data.accessToken;
            const newRefreshToken = data.refreshToken ?? stored.refreshToken;

            if (!newAccessToken) {
                throw new Error("Refresh endpoint did not return access token");
            }

            const updated = {
                ...stored,
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
                userId: data.id ?? stored.userId,
                username: data.username ?? stored.username,
                role: data.role ?? stored.role
            };

            persistUser(updated);
            scheduleRefresh(newAccessToken);
            console.info("AuthContext: Tokens refreshed successfully");

            return updated;
        } catch (err) {
            console.error("AuthContext: Refresh failed:", err?.response?.status, err?.response?.data || err.message);
            throw err;
        } finally {
            isRefreshingRef.current = false;
        }
    };

    const login = (userData) => {
        if (!userData) return;
        persistUser(userData);
        if (userData.accessToken) scheduleRefresh(userData.accessToken);
    };

    const logout = () => {
        clearScheduledRefresh();
        clearStoredUser();
        window.location.href = "/login";
    };

    const updateAccessToken = (token) => {
        const stored = readStoredUser();
        if (!stored) return;
        const updated = { ...stored, accessToken: token };
        persistUser(updated);
        if (token) scheduleRefresh(token);
    };

    // FIXED: Initialize auth state on mount
    useEffect(() => {
        const initializeAuth = async () => {
            const stored = readStoredUser();

            if (!stored?.accessToken || !stored?.refreshToken) {
                console.log("No stored credentials found");
                setIsInitializing(false);
                return;
            }

            let needsRefresh = false;

            try {
                const decoded = jwtDecode(stored.accessToken);
                const now = Date.now();
                const expMs = decoded?.exp ? decoded.exp * 1000 : 0;

                // Check if token is expired or will expire soon
                if (expMs <= now) {
                    console.log("Access token is expired, will refresh");
                    needsRefresh = true;
                } else if (expMs - now < REFRESH_MARGIN_MS) {
                    console.log("Access token expires soon, will refresh");
                    needsRefresh = true;
                }
            } catch (e) {
                console.warn("Failed to decode access token:", e);
                needsRefresh = true;
            }

            if (needsRefresh) {
                try {
                    console.log("Refreshing tokens on app initialization...");
                    const refreshed = await refreshTokens();
                    setUser(refreshed);
                    setIsAuthenticated(true);
                } catch (err) {
                    console.error("Failed to refresh tokens on init:", err);
                    clearStoredUser();
                }
            } else {
                console.log("Access token is valid, using stored credentials");
                setUser(stored);
                setIsAuthenticated(true);
                scheduleRefresh(stored.accessToken);
            }

            setIsInitializing(false);
        };

        initializeAuth();

        return () => {
            clearScheduledRefresh();
        };
    }, []); // Run only once on mount

    // Listen for token refresh events from api.js
    useEffect(() => {
        const handler = (ev) => {
            try {
                const detail = ev?.detail || {};
                const { accessToken, refreshToken, user: updatedUser } = detail;

                if (updatedUser) {
                    persistUser(updatedUser);
                    if (updatedUser.accessToken) scheduleRefresh(updatedUser.accessToken);
                } else if (accessToken) {
                    updateAccessToken(accessToken);
                    if (refreshToken) {
                        const current = readStoredUser() || {};
                        const merged = { ...current, refreshToken };
                        persistUser(merged);
                    }
                }
            } catch (e) {
                console.warn("Error handling auth:token_refreshed event:", e);
            }
        };

        window.addEventListener("auth:token_refreshed", handler);
        return () => window.removeEventListener("auth:token_refreshed", handler);
    }, []);

    // Sync auth state across browser tabs
    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === "user") {
                const newVal = e.newValue ? JSON.parse(e.newValue) : null;
                if (!newVal) {
                    clearScheduledRefresh();
                    setUser(null);
                    setIsAuthenticated(false);
                } else {
                    setUser(newVal);
                    setIsAuthenticated(Boolean(newVal?.accessToken));
                    if (newVal?.accessToken) scheduleRefresh(newVal.accessToken);
                }
            }
        };

        window.addEventListener("storage", onStorage);
        return () => window.removeEventListener("storage", onStorage);
    }, []);

    // Show loading state during initialization
    if (isInitializing) {
        return <div>Loading...</div>; // Or your custom loading component
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated,
                login,
                logout,
                updateAccessToken,
                refreshTokens
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);