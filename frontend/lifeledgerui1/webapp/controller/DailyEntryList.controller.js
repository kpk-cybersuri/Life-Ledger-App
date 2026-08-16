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

          const enrichedData = (data || []).map(
            function (entry) {
              return Object.assign({}, entry, {
                day_of_week: this._getDayOfWeek(entry.entry_date),
              });
            }.bind(this)
          );

          model.setProperty("/entries", enrichedData);

          // model.setProperty("/entries", data || []);

          if (!data || data.length === 0) {
            this._showMessage("No daily entries found.", "Information");
            return;
          }

          MessageToast.show("Daily entries loaded");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onEntryPress: function (event) {
        const listItem = event.getParameter("listItem") || event.getSource();
        const context = listItem.getBindingContext("list");

        if (!context) {
          MessageBox.error("Could not read selected row");
          return;
        }

        const entry = context.getObject();

        if (!entry || !entry.entry_id) {
          MessageBox.error("Entry ID missing");
          return;
        }

        this.getOwnerComponent().getRouter().navTo("DailyEntryDetail", {
          entry_id: entry.entry_id,
        });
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

      onHome: function () {
        this.getOwnerComponent().getRouter().navTo("Home");
      },

      _getDayOfWeek: function (dateString) {
        if (!dateString) {
          return "";
        }

        const date = new Date(dateString + "T00:00:00");

        return date.toLocaleDateString("en-US", {
          weekday: "short",
        });
      },
    });
  }
);
