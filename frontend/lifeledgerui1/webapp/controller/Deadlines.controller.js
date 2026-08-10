sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "lifeledgerui1/model/config",
    "lifeledgerui1/model/auth",
  ],
  function (
    Controller,
    JSONModel,
    Fragment,
    MessageToast,
    MessageBox,
    Config,
    Auth
  ) {
    "use strict";

    return Controller.extend("lifeledgerui1.controller.Deadlines", {
      onInit: function () {
        this.getView().setModel(
          new JSONModel({
            items: [],
            draft: {
              title: "",
              deadline_type: "OTHER",
              description: "",
              target_date: "",
              target_time: "23:59:00",
            },
          }),
          "deadlines"
        );

        this._loadDeadlines();

        this._timerHandle = setInterval(
          function () {
            this._refreshCountdownTexts();
          }.bind(this),
          1000
        );
      },

      onExit: function () {
        if (this._timerHandle) {
          clearInterval(this._timerHandle);
          this._timerHandle = null;
        }
      },

      _loadDeadlines: async function () {
        try {
          const response = await fetch(Config.API_BASE_URL + "/deadlines", {
            method: "GET",
            headers: Auth.getAuthHeaders(),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load deadlines");
          }

          const items = (data || []).map(function (item) {
            return Object.assign({}, item, {
              remainingText: "",
              elapsedText: "",
              targetDisplay: "Target: " + item.target_datetime,
            });
          });

          this.getView().getModel("deadlines").setProperty("/items", items);
          this._refreshCountdownTexts();

          MessageToast.show("Deadlines refreshed.");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _pad: function (number) {
        return String(number).padStart(2, "0");
      },

      _formatDuration: function (milliseconds) {
        const totalSeconds = Math.max(Math.floor(milliseconds / 1000), 0);

        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        return (
          this._pad(days) +
          ":" +
          this._pad(hours) +
          ":" +
          this._pad(minutes) +
          ":" +
          this._pad(seconds)
        );
      },

      _refreshCountdownTexts: function () {
        const model = this.getView().getModel("deadlines");
        const items = model.getProperty("/items") || [];
        const now = new Date();

        items.forEach(
          function (item) {
            const target = new Date(item.target_datetime);
            const created = new Date(item.created_at);

            const remainingMs = target.getTime() - now.getTime();
            const elapsedMs = now.getTime() - created.getTime();

            if (remainingMs <= 0) {
              item.remainingText = "00:00:00:00";
              item.elapsedText =
                "Created " + this._formatDuration(elapsedMs) + " ago";
              item.status = "OVERDUE";
            } else {
              item.remainingText = this._formatDuration(remainingMs);
              item.elapsedText =
                "Created " + this._formatDuration(elapsedMs) + " ago";
            }
          }.bind(this)
        );

        model.setProperty("/items", items);
      },

      onOpenCreateDialog: async function () {
        const model = this.getView().getModel("deadlines");

        model.setProperty("/draft", {
          title: "",
          deadline_type: "OTHER",
          description: "",
          target_date: "",
          target_time: "23:59:00",
        });

        if (!this._createDialog) {
          this._createDialog = await Fragment.load({
            id: this.getView().getId(),
            name: "lifeledgerui1.fragment.CreateDeadlineDialog",
            controller: this,
          });

          this.getView().addDependent(this._createDialog);
        }

        this._createDialog.open();
      },

      onCloseCreateDialog: function () {
        if (this._createDialog) {
          this._createDialog.close();
        }
      },

      onCreateDeadline: async function () {
        try {
          const model = this.getView().getModel("deadlines");
          const draft = model.getProperty("/draft");

          if (!draft.title || draft.title.trim() === "") {
            MessageBox.error("Title is required");
            return;
          }

          if (!draft.target_date) {
            MessageBox.error("Target date is required");
            return;
          }

          if (!draft.target_time) {
            MessageBox.error("Target time is required");
            return;
          }

          const targetDateTime = draft.target_date + "T" + draft.target_time;

          const targetDateObject = new Date(targetDateTime);
          const now = new Date();

          if (targetDateObject <= now) {
            MessageBox.error("Deadline date and time must be in the future");
            return;
          }

          const payload = {
            title: draft.title,
            deadline_type: draft.deadline_type || "OTHER",
            description: draft.description || null,
            target_datetime: targetDateTime,
          };

          const response = await fetch(Config.API_BASE_URL + "/deadlines", {
            method: "POST",
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify(payload),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to create deadline");
          }

          if (this._createDialog) {
            this._createDialog.close();
          }

          MessageToast.show(
            "Deadline created successfully. Timer is now active."
          );
          this._loadDeadlines();
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onCompleteDeadline: async function (event) {
        const context = event.getSource().getBindingContext("deadlines");

        if (!context) {
          MessageBox.error("Could not read selected deadline");
          return;
        }

        const item = context.getObject();

        try {
          const response = await fetch(
            Config.API_BASE_URL + "/deadlines/" + item.target_id,
            {
              method: "PATCH",
              headers: Auth.getAuthHeaders(),
              body: JSON.stringify({
                status: "COMPLETED",
              }),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to complete deadline");
          }

          MessageToast.show("Deadline marked as completed.");
          this._loadDeadlines();
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onDeleteDeadline: async function (event) {
        const context = event.getSource().getBindingContext("deadlines");

        if (!context) {
          MessageBox.error("Could not read selected deadline");
          return;
        }

        const item = context.getObject();

        MessageBox.confirm("Delete this deadline?", {
          onClose: async function (action) {
            if (action !== MessageBox.Action.OK) {
              return;
            }

            try {
              const response = await fetch(
                Config.API_BASE_URL + "/deadlines/" + item.target_id,
                {
                  method: "DELETE",
                  headers: Auth.getAuthHeaders(),
                }
              );

              const data = await response.json();

              if (!response.ok) {
                throw new Error(data.detail || "Failed to delete deadline");
              }

              MessageToast.show("Deadline deleted successfully.");
              this._loadDeadlines();
            } catch (error) {
              MessageBox.error(error.message);
            }
          }.bind(this),
        });
      },

      onRefresh: function () {
        this._loadDeadlines();
      },

      onHome: function () {
        this.getOwnerComponent().getRouter().navTo("Home");
      },

      onLogout: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },
    });
  }
);
