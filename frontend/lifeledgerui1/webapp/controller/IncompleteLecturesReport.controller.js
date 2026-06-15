sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "lifeledgerui1/model/config",
    "lifeledgerui1/model/auth",
  ],
  function (Controller, JSONModel, MessageToast, MessageBox, Config, Auth) {
    "use strict";

    return Controller.extend(
      "lifeledgerui1.controller.IncompleteLecturesReport",
      {
        onInit: function () {
          this.getView().setModel(
            new JSONModel({
              items: [],
            }),
            "lectures"
          );

          this._loadLectures();
        },

        _loadLectures: async function () {
          try {
            const response = await fetch(
              Config.API_BASE_URL + "/lectures/incomplete",
              {
                method: "GET",
                headers: Auth.getAuthHeaders(),
              }
            );

            const data = await response.json();

            if (!response.ok) {
              throw new Error(
                data.detail || "Failed to load incomplete lectures"
              );
            }

            this.getView()
              .getModel("lectures")
              .setProperty("/items", data || []);

            if (data && data.length > 0) {
              MessageToast.show(
                "Recommended: Find time today and finish the lecture which is almost done, please don't be lazy, need to get yo life up.",
                {
                  duration: 6000,
                  width: "40em",
                }
              );
            } else {
              MessageToast.show("No incomplete lectures. Good. Keep it clean.");
            }
          } catch (error) {
            MessageBox.error(error.message);
          }
        },

        onRefresh: function () {
          this._loadLectures();
        },

        onHome: function () {
          this.getOwnerComponent().getRouter().navTo("Home");
        },

        onLogout: function () {
          Auth.clearToken();
          this.getOwnerComponent().getRouter().navTo("Login");
        },
      }
    );
  }
);
