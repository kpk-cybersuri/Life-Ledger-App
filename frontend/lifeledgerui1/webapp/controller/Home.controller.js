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

    return Controller.extend("lifeledgerui1.controller.Home", {
      onInit: function () {
        this.getView().setModel(
          new JSONModel({
            quoteText: "Loading quote...",
            quoteAuthor: "",
            quoteSource: "",
          }),
          "home"
        );

        this._loadQuote();
      },

      _loadQuote: async function () {
        try {
          const response = await fetch(
            Config.API_BASE_URL + "/quotes/motivational",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load quote");
          }

          const model = this.getView().getModel("home");

          model.setProperty("/quoteText", '"' + data.quote + '"');
          model.setProperty("/quoteAuthor", "- " + data.author);
          model.setProperty("/quoteSource", "Source: " + data.source);
          MessageToast.show("Quote loaded - Home Page.");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onRefreshQuote: function () {
        this._loadQuote();
      },

      onOpenDailyForm: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryForm");
      },

      onOpenEntries: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryList");
      },

      onOpenLectures: function () {
        this.getOwnerComponent().getRouter().navTo("IncompleteLecturesReport");
      },

      onOpenDeadlines: function () {
        this.getOwnerComponent().getRouter().navTo("Deadlines");
      },

      onLogout: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },
    });
  }
);
