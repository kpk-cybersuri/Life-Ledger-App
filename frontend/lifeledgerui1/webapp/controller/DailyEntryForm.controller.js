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

    return Controller.extend("lifeledgerui1.controller.DailyEntryForm", {
      onInit: function () {
        this._initModels();
        this._loadLocations();
      },

      _getTodayDate: function () {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      },

      _initModels: function () {
        const formData = {
          selectedTab: "dayInfo",

          pageMessage: "",
          pageMessageType: "Information",
          pageMessageVisible: false,

          sectionEnabled: {
            dayInfo: true,
            lifestyle: false,
            expense: false,
            lecture: false,
            coding: false,
            journal: false,
          },

          sectionSaved: {
            dayInfo: false,
            lifestyle: false,
            expense: false,
            lecture: false,
            coding: false,
            journal: false,
          },

          sectionErrors: {
            dayInfo: "",
            lifestyle: "",
            expense: "",
            lecture: "",
            coding: "",
            journal: "",
          },

          sectionErrorVisible: {
            dayInfo: false,
            lifestyle: false,
            expense: false,
            lecture: false,
            coding: false,
            journal: false,
          },

          fieldState: {
            entry_date: {
              state: "None",
              text: "",
            },
            wake_up_time: {
              state: "None",
              text: "",
            },
            primary_location_id: {
              state: "None",
              text: "",
              visible: false,
            },
            prayer_rounds: {
              state: "None",
              text: "",
            },
            masturbation_count: {
              state: "None",
              text: "",
            },
            screen_time_minutes: {
              state: "None",
              text: "",
            },
            short_video_minutes: {
              state: "None",
              text: "",
            },
            short_video_count_estimate: {
              state: "None",
              text: "",
            },
          },

          entry: {
            entry_date: this._getTodayDate(),
            wake_up_time: "",
            gym_done: false,
            primary_location_id: "",

            prayer_rounds: "",
            masturbation_count: "",
            screen_time_minutes: "",
            short_video_minutes: "",
            short_video_count_estimate: "",
          },
        };

        const lookupData = {
          locations: [],
        };

        this.getView().setModel(new JSONModel(formData), "form");
        this.getView().setModel(new JSONModel(lookupData), "lookup");
      },

      _loadLocations: async function () {
        try {
          const response = await fetch(
            Config.API_BASE_URL + "/lookups/locations",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load locations");
          }

          this.getView().getModel("lookup").setProperty("/locations", data);

          if (!data || data.length === 0) {
            this._showPageMessage(
              "No locations found. Please insert locations in DB before using the form.",
              "Warning"
            );
          }
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _showPageMessage: function (message, type) {
        const model = this.getView().getModel("form");
        model.setProperty("/pageMessage", message);
        model.setProperty("/pageMessageType", type || "Information");
        model.setProperty("/pageMessageVisible", true);
      },

      _clearPageMessage: function () {
        const model = this.getView().getModel("form");
        model.setProperty("/pageMessage", "");
        model.setProperty("/pageMessageVisible", false);
      },

      _setFieldState: function (fieldName, state, text) {
        const model = this.getView().getModel("form");

        model.setProperty(`/fieldState/${fieldName}/state`, state);
        model.setProperty(`/fieldState/${fieldName}/text`, text);

        if (fieldName === "primary_location_id") {
          model.setProperty(
            `/fieldState/${fieldName}/visible`,
            state === "Error"
          );
        }
      },

      _clearDayInfoErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/dayInfo", "");
        model.setProperty("/sectionErrorVisible/dayInfo", false);

        this._setFieldState("entry_date", "None", "");
        this._setFieldState("wake_up_time", "None", "");
        this._setFieldState("primary_location_id", "None", "");
      },

      _isFutureDate: function (dateString) {
        const selectedDate = new Date(dateString + "T00:00:00");
        const today = new Date(this._getTodayDate() + "T00:00:00");

        return selectedDate > today;
      },

      _validateDayInfoClientSide: function () {
        const model = this.getView().getModel("form");
        const entry = model.getProperty("/entry");

        let isValid = true;
        let errorMessages = [];

        this._clearDayInfoErrors();

        if (!entry.entry_date) {
          this._setFieldState("entry_date", "Error", "Entry date is required");
          errorMessages.push("Entry date is required");
          isValid = false;
        } else if (this._isFutureDate(entry.entry_date)) {
          this._setFieldState(
            "entry_date",
            "Error",
            "Future date entries are not allowed"
          );
          errorMessages.push("Future date entries are not allowed");
          isValid = false;
        }

        if (!entry.wake_up_time) {
          this._setFieldState(
            "wake_up_time",
            "Error",
            "Wake-up time is required"
          );
          errorMessages.push("Wake-up time is required");
          isValid = false;
        }

        if (!entry.primary_location_id) {
          this._setFieldState(
            "primary_location_id",
            "Error",
            "Primary location is required"
          );
          errorMessages.push("Primary location is required");
          isValid = false;
        }

        if (!isValid) {
          model.setProperty("/sectionErrors/dayInfo", errorMessages.join(". "));
          model.setProperty("/sectionErrorVisible/dayInfo", true);
        }

        return isValid;
      },

      _checkDuplicateDate: async function (entryDate) {
        const response = await fetch(
          Config.API_BASE_URL + "/daily-entries/by-date/" + entryDate,
          {
            method: "GET",
            headers: Auth.getAuthHeaders(),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Failed to check entry date");
        }

        return data.exists === true;
      },

      onSaveDayInfo: async function () {
        const model = this.getView().getModel("form");
        const entry = model.getProperty("/entry");

        try {
          this._clearPageMessage();

          const isClientValid = this._validateDayInfoClientSide();

          if (!isClientValid) {
            return;
          }

          const duplicateExists = await this._checkDuplicateDate(
            entry.entry_date
          );

          if (duplicateExists) {
            this._setFieldState(
              "entry_date",
              "Error",
              "Entry already exists for this date"
            );
            model.setProperty(
              "/sectionErrors/dayInfo",
              "Entry already exists for this date"
            );
            model.setProperty("/sectionErrorVisible/dayInfo", true);
            return;
          }

          model.setProperty("/sectionSaved/dayInfo", true);

          model.setProperty("/sectionEnabled/dayInfo", false);
          model.setProperty("/sectionEnabled/lifestyle", true);

          model.setProperty("/selectedTab", "lifestyle");

          MessageToast.show("Day Info saved");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onTabSelect: function (event) {
        const selectedKey = event.getParameter("key");
        const model = this.getView().getModel("form");
        const enabled = model.getProperty("/sectionEnabled/" + selectedKey);

        if (!enabled) {
          MessageToast.show("Complete previous section first");
          model.setProperty("/selectedTab", "dayInfo");
        }
      },

      onBackToDayInfo: function () {
        this.getView().getModel("form").setProperty("/selectedTab", "dayInfo");
      },

      onGoToList: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryList");
      },

      onLogout: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },

      _clearLifestyleErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/lifestyle", "");
        model.setProperty("/sectionErrorVisible/lifestyle", false);

        this._setFieldState("prayer_rounds", "None", "");
        this._setFieldState("masturbation_count", "None", "");
        this._setFieldState("screen_time_minutes", "None", "");
        this._setFieldState("short_video_minutes", "None", "");
        this._setFieldState("short_video_count_estimate", "None", "");
      },

      _isValidNonNegativeNumber: function (value) {
        if (value === "" || value === null || value === undefined) {
          return false;
        }

        const numberValue = Number(value);
        return !isNaN(numberValue) && numberValue >= 0;
      },

      _isValidOptionalNonNegativeNumber: function (value) {
        if (value === "" || value === null || value === undefined) {
          return true;
        }

        const numberValue = Number(value);
        return !isNaN(numberValue) && numberValue >= 0;
      },

      _validateLifestyleClientSide: function () {
        const model = this.getView().getModel("form");
        const entry = model.getProperty("/entry");

        let isValid = true;
        let errorMessages = [];

        this._clearLifestyleErrors();

        if (!this._isValidNonNegativeNumber(entry.prayer_rounds)) {
          this._setFieldState(
            "prayer_rounds",
            "Error",
            "Prayer rounds is required and cannot be negative"
          );
          errorMessages.push(
            "Prayer rounds is required and cannot be negative"
          );
          isValid = false;
        }

        if (!this._isValidNonNegativeNumber(entry.masturbation_count)) {
          this._setFieldState(
            "masturbation_count",
            "Error",
            "Masturbation count is required and cannot be negative"
          );
          errorMessages.push(
            "Masturbation count is required and cannot be negative"
          );
          isValid = false;
        }

        if (!this._isValidNonNegativeNumber(entry.screen_time_minutes)) {
          this._setFieldState(
            "screen_time_minutes",
            "Error",
            "Screen time minutes is required and cannot be negative"
          );
          errorMessages.push(
            "Screen time minutes is required and cannot be negative"
          );
          isValid = false;
        }

        if (!this._isValidNonNegativeNumber(entry.short_video_minutes)) {
          this._setFieldState(
            "short_video_minutes",
            "Error",
            "Short video minutes is required and cannot be negative"
          );
          errorMessages.push(
            "Short video minutes is required and cannot be negative"
          );
          isValid = false;
        }

        if (
          !this._isValidOptionalNonNegativeNumber(
            entry.short_video_count_estimate
          )
        ) {
          this._setFieldState(
            "short_video_count_estimate",
            "Error",
            "Short video count estimate cannot be negative"
          );
          errorMessages.push("Short video count estimate cannot be negative");
          isValid = false;
        }

        if (!isValid) {
          model.setProperty(
            "/sectionErrors/lifestyle",
            errorMessages.join(". ")
          );
          model.setProperty("/sectionErrorVisible/lifestyle", true);
        }

        return isValid;
      },

      onSaveLifestyle: function () {
        const model = this.getView().getModel("form");

        const isValid = this._validateLifestyleClientSide();

        if (!isValid) {
          return;
        }

        model.setProperty("/sectionSaved/lifestyle", true);

        model.setProperty("/sectionEnabled/lifestyle", false);
        model.setProperty("/sectionEnabled/expense", true);

        model.setProperty("/selectedTab", "expense");

        MessageToast.show("Lifestyle saved");
      },

      // -------------------------
    });
  }
);
