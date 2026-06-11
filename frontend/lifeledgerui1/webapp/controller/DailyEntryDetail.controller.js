sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "lifeledgerui1/model/config",
    "lifeledgerui1/model/auth",
  ],
  function (Controller, JSONModel, MessageBox, MessageToast, Config, Auth) {
    "use strict";

    return Controller.extend("lifeledgerui1.controller.DailyEntryDetail", {
      onInit: function () {
        this.getView().setModel(
          new JSONModel({
            entry: {},
            expenses: [],
            lectures: [],
            coding_problems: [],
            message: "",
            messageType: "Information",
            messageVisible: false,
          }),
          "detail"
        );

        this.getOwnerComponent()
          .getRouter()
          .getRoute("DailyEntryDetail")
          .attachPatternMatched(this._onRouteMatched, this);
      },

      _onRouteMatched: function (event) {
        const entryId = event.getParameter("arguments").entry_id;

        if (!entryId) {
          MessageBox.error("Entry ID missing");
          return;
        }

        this._loadEntryDetails(entryId);
      },

      _showMessage: function (message, type) {
        const model = this.getView().getModel("detail");
        model.setProperty("/message", message);
        model.setProperty("/messageType", type || "Information");
        model.setProperty("/messageVisible", true);
      },

      _hideMessage: function () {
        const model = this.getView().getModel("detail");
        model.setProperty("/message", "");
        model.setProperty("/messageVisible", false);
      },

      _loadEntryDetails: async function (entryId) {
        try {
          this._hideMessage();

          const response = await fetch(
            Config.API_BASE_URL + "/daily-entries/" + entryId + "/details",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load entry details");
          }

          const model = this.getView().getModel("detail");
          model.setProperty("/entry", data.entry || {});
          model.setProperty("/expenses", data.expenses || []);
          model.setProperty("/lectures", data.lectures || []);
          model.setProperty("/coding_problems", data.coding_problems || []);

          MessageToast.show("Entry details loaded");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onBackToList: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryList");
      },

      onLogout: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },
    });
  }
);
