sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "lifeledgerui1/model/config",
    "lifeledgerui1/model/auth"
], function (Controller, MessageToast, MessageBox, Config, Auth) {
    "use strict";

    return Controller.extend("lifeledgerui1.controller.Login", {

        onInit: function () {
            if (Auth.isLoggedIn()) {
                MessageToast.show("Already logged in");
            }
        },

        onLogin: async function () {
            const username = this.byId("usernameInput").getValue().trim();
            const password = this.byId("passwordInput").getValue();

            if (!username || !password) {
                MessageBox.warning("Please enter username and password");
                return;
            }

            try {
                const response = await fetch(Config.API_BASE_URL + "/auth/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username,
                        password: password
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.detail || "Login failed");
                }

                Auth.saveToken(data.access_token);
                Auth.saveUser({
                    user_id: data.user_id,
                    username: data.username
                });

                MessageToast.show("Login successful");

                console.log("JWT Token:", data.access_token);
                console.log("Logged-in user:", data);

            } catch (error) {
                MessageBox.error(error.message);
            }
        }

    });
});