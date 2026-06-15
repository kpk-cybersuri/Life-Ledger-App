sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "lifeledgerui1/model/config",
    "lifeledgerui1/model/auth",
  ],
  function (Controller, MessageToast, MessageBox, Config, Auth) {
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
          const loginResponse = await fetch(
            Config.API_BASE_URL + "/auth/login",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                username: username,
                password: password,
              }),
            }
          );

          const loginData = await loginResponse.json();

          if (!loginResponse.ok) {
            throw new Error(loginData.detail || "Login failed");
          }

          Auth.saveToken(loginData.access_token);
          Auth.saveUser({
            user_id: loginData.user_id,
            username: loginData.username,
          });

          MessageToast.show("Login successful");

          console.log("JWT Token:", loginData.access_token);
          console.log("Logged-in user:", loginData);

          const todayResponse = await fetch(
            Config.API_BASE_URL + "/daily-entries/today",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const todayData = await todayResponse.json();

          if (!todayResponse.ok) {
            throw new Error(
              todayData.detail || "Failed to check today's entry"
            );
          }

          if (todayData.exists === true) {
            MessageToast.show("Today's entry already exists. Opening Home.");
            this.getOwnerComponent().getRouter().navTo("Home");
          } else {
            MessageToast.show("Please fill today's Journal Entry.");
            this.getOwnerComponent().getRouter().navTo("DailyEntryForm");
          }
          
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      // -----
    });
  }
);
