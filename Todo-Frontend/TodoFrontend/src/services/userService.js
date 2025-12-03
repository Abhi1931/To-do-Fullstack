// src/services/userService.js
import api from "../utils/axiosInterceptor.js";

export const userService = {
    getAllUsers: async () => {
        try {
            const response = await api.get("/admin/users");
            return response.data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            console.error("Error fetching users:", msg);
            throw new Error(msg || "Failed to fetch users.");
        }
    },

    // support cascade param if needed: deleteUser(userId, cascade = false)
    deleteUser: async (userId, cascade = false) => {
        try {
            const url = `/admin/users/api/${userId}${cascade ? "?cascade=true" : ""}`;
            const response = await api.delete(url);
            return response.data;
        } catch (error) {
            // If backend returns { message, taskCount } on 409, forward that object
            const serverData = error.response?.data;
            if (error.response?.status === 409 && serverData) {
                // rethrow object so UI can present confirm modal with taskCount
                throw serverData;
            }
            const msg = serverData?.message || error.message;
            console.error("❌ Failed to delete user:", msg);
            throw new Error(msg || "Failed to delete user.");
        }
    },

    getUserProfile: async (userId) => {
        try {
            const response = await api.get(`/user/profile/${userId}`);
            return response.data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            console.error("Error fetching user profile:", msg);
            throw new Error(msg || "Failed to fetch user profile.");
        }
    },

    updateUserProfile: async (userId, userData) => {
        try {
            const response = await api.put(`/user/profile/${userId}`, userData);
            return response.data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            console.error("Error updating user profile:", msg);
            throw new Error(msg || "Failed to update profile.");
        }
    }
};