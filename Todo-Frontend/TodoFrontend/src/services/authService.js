
import api from "../utils/axiosInterceptor.js";

// note: keep error handling minimal here; UI can show returned error.message
export const authService = {
    login: async (username, password) => {
        try {
            const res = await api.post("/auth/login", { username, password }, { withCredentials: true });
            const data = res.data || {};

            const userObj = {
                accessToken: data.accessToken,
                refreshToken: data.refreshToken, // may be undefined if cookie-based
                userId: data.userId ?? data.id,
                username: data.username ?? username,
                role: data.role ?? data.roles
            };

            localStorage.setItem("user", JSON.stringify(userObj));
            if (userObj.accessToken) localStorage.setItem("accessToken", userObj.accessToken);
            if (userObj.refreshToken) localStorage.setItem("refreshToken", userObj.refreshToken);

            return userObj;
        } catch (error) {
            const msg = error.response?.data?.message || error.response?.data || error.message;
            throw new Error(msg);
        }
    },

    register: async (userData) => {
        try {
            const response = await api.post("/auth/register", userData);
            return response.data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            throw new Error(msg || "Failed to register. Please try again.");
        }
    },

    registerAdmin: async (adminData, adminId) => {
        try {
            const response = await api.post(`/auth/register/admin/${adminId}`, adminData);
            return response.data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            throw new Error(msg || "Failed to register admin. Please try again.");
        }
    },

    logout: () => {
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        // if backend has logout endpoint that clears cookies, call it:
        // await api.post('/auth/logout', {}, { withCredentials: true });
        window.location.href = "/login";
    }
};