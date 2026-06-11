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

    return Controller.extend("lifeledgerui1.controller.DailyEntryList", {
      onInit: function () {
        this.getView().setModel(
          new JSONModel({
            entries: [],
            latestNotes: "",
            message: "",
            messageType: "Information",
            messageVisible: false,
          }),
          "list"
        );

        this._loadDailyEntries();
      },

      _showMessage: function (message, type) {
        const model = this.getView().getModel("list");
        model.setProperty("/message", message);
        model.setProperty("/messageType", type || "Information");
        model.setProperty("/messageVisible", true);
      },

      _hideMessage: function () {
        const model = this.getView().getModel("list");
        model.setProperty("/message", "");
        model.setProperty("/messageVisible", false);
      },

      _formatLatestNotes: function (entry) {
        if (!entry) {
          return "";
        }

        return [
          "Date: " + (entry.entry_date || ""),
          "",
          "Diet Notes:",
          entry.diet_notes || "",
          "",
          "Office Work Notes:",
          entry.office_work_notes || "",
          "",
          "General Notes:",
          entry.general_notes || "",
        ].join("\n");
      },

      _loadDailyEntries: async function () {
        try {
          this._hideMessage();

          const response = await fetch(Config.API_BASE_URL + "/daily-entries", {
            method: "GET",
            headers: Auth.getAuthHeaders(),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load daily entries");
          }

          const model = this.getView().getModel("list");
          model.setProperty("/entries", data || []);

          if (!data || data.length === 0) {
            model.setProperty("/latestNotes", "");
            this._showMessage("No daily entries found.", "Information");
            return;
          }

          model.setProperty("/latestNotes", this._formatLatestNotes(data[0]));

          MessageToast.show("Daily entries loaded");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onRefresh: function () {
        this._loadDailyEntries();
      },

      onNewEntry: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryForm");
      },

      onLogout: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },
    });
  }
);
