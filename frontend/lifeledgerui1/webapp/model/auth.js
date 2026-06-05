sap.ui.define([], function () {
    "use strict";

    const TOKEN_KEY = "lifeledger_access_token";
    const USER_KEY = "lifeledger_user";

    return {
        saveToken: function (token) {
            sessionStorage.setItem(TOKEN_KEY, token);
        },

        getToken: function () {
            return sessionStorage.getItem(TOKEN_KEY);
        },

        clearToken: function () {
            sessionStorage.removeItem(TOKEN_KEY);
            sessionStorage.removeItem(USER_KEY);
        },

        isLoggedIn: function () {
            return !!sessionStorage.getItem(TOKEN_KEY);
        },

        saveUser: function (user) {
            sessionStorage.setItem(USER_KEY, JSON.stringify(user));
        },

        getUser: function () {
            const user = sessionStorage.getItem(USER_KEY);
            return user ? JSON.parse(user) : null;
        },

        getAuthHeaders: function () {
            const token = sessionStorage.getItem(TOKEN_KEY);

            return {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            };
        }
    };
});