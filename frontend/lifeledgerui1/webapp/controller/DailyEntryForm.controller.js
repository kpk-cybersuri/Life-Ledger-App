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
            brush_time: {
              state: "None",
              text: "",
            },
            breakfast_time: {
              state: "None",
              text: "",
            },
            lunch_time: {
              state: "None",
              text: "",
            },
            dinner_time: {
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
            hours_slept_during_day: {
              state: "None",
              text: "",
            },
            // short_video_count_estimate: {
            //   state: "None",
            //   text: "",
            // },
            expense_amount: {
              state: "None",
              text: "",
            },
            lecture_total_duration_minutes: {
              state: "None",
              text: "",
            },
            lecture_watched_minutes: {
              state: "None",
              text: "",
            },
            lecture_progress_percent: {
              state: "None",
              text: "",
            },
            coding_problem_name: {
              state: "None",
              text: "",
            },
            diet_notes: {
              state: "None",
              text: "",
            },
            office_work_notes: {
              state: "None",
              text: "",
            },
            general_notes: {
              state: "None",
              text: "",
            },
            personal_goals_notes: {
              state: "None",
              text: "",
            },
          },

          entry: {
            entry_date: this._getTodayDate(),
            wake_up_time: "",
            brush_time: "",
            breakfast_time: "",
            lunch_time: "",
            dinner_time: "",
            gym_done: false,
            primary_location_id: "",

            prayer_rounds: "",
            body_weight_kg: "",
            masturbation_count: "",
            screen_time_minutes: "",
            short_video_minutes: "",
            hours_slept_during_day: "",
            short_video_count_estimate: null,

            expense: {
              expense_category_id: "",
              amount: "",
              description: "",
              spent_at: "",
            },

            expenses: [],

            lecture: {
              mode: "NEW",
              watch_input_mode: "TODAY",
              lecture_id: "",
              subject_id: "",
              lecture_title: "",
              source_platform: "",
              lecture_url: "",
              total_duration_minutes: "",
              watched_minutes: "",
              progress_percent: "",
              completed_today: false,
              notes: "",
            },

            lectures: [],

            coding: {
              platform_id: "",
              problem_name: "",
              problem_url: "",
              difficulty: "UNKNOWN",
              topic: "",
              solved: true,
              notes: "",
            },

            coding_problems: [],

            diet_notes: "",
            office_work_notes: "",
            general_notes: "",
            personal_goals_notes: "",
            browser_daily_analytics_id: null,
            self_productivity_score: "",
            office_productivity_score: "",
            day_quality_score: "",
          },
        };

        const lookupData = {
          locations: [],
          expenseCategories: [],
          studySubjects: [],
          incompleteLectures: [],
          codingPlatforms: [],
        };

        this.getView().setModel(new JSONModel(formData), "form");
        this.getView().setModel(new JSONModel(lookupData), "lookup");
        this.getView().setModel(
          new JSONModel({
            payload: null,
            payloadText: "",
          }),
          "preview"
        );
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
          model.setProperty("/selectedTab", this._getCurrentAllowedTab());
          return;
        }

        if (selectedKey === "expense") {
          this._loadExpenseCategories();
        }

        if (selectedKey === "lecture") {
          this._loadStudySubjects();
          this._loadIncompleteLectures();
        }

        if (selectedKey === "coding") {
          this._loadCodingPlatforms();
        }
      },

      _getCurrentAllowedTab: function () {
        const model = this.getView().getModel("form");
        const sectionEnabled = model.getProperty("/sectionEnabled");

        if (sectionEnabled.journal) {
          return "journal";
        }
        if (sectionEnabled.coding) {
          return "coding";
        }
        if (sectionEnabled.lecture) {
          return "lecture";
        }
        if (sectionEnabled.expense) {
          return "expense";
        }
        if (sectionEnabled.lifestyle) {
          return "lifestyle";
        }

        return "dayInfo";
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
        this._setFieldState("hours_slept_during_day", "None", "");
        // this._setFieldState("short_video_count_estimate", "None", "");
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
          entry.hours_slept_during_day !== "" &&
          entry.hours_slept_during_day !== null &&
          entry.hours_slept_during_day !== undefined
        ) {
          const hoursSlept = Number(entry.hours_slept_during_day);

          if (isNaN(hoursSlept) || hoursSlept < 0 || hoursSlept > 24) {
            this._setFieldState(
              "hours_slept_during_day",
              "Error",
              "Hours slept during day must be between 0 and 24"
            );
            errorMessages.push(
              "Hours slept during day must be between 0 and 24"
            );
            isValid = false;
          }
        }

        if (
          entry.body_weight_kg !== "" &&
          entry.body_weight_kg !== null &&
          entry.body_weight_kg !== undefined
        ) {
          const bodyWeight = Number(entry.body_weight_kg);

          if (isNaN(bodyWeight) || bodyWeight < 20 || bodyWeight > 250) {
            model.setProperty(
              "/sectionErrors/lifestyle",
              "Body weight must be between 20 and 250 kg"
            );
            model.setProperty("/sectionErrorVisible/lifestyle", true);
            return false;
          }
        }

        // if (
        //   !this._isValidOptionalNonNegativeNumber(
        //     entry.short_video_count_estimate
        //   )
        // ) {
        //   this._setFieldState(
        //     "short_video_count_estimate",
        //     "Error",
        //     "Short video count estimate cannot be negative"
        //   );
        //   errorMessages.push("Short video count estimate cannot be negative");
        //   isValid = false;
        // }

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

        this._loadExpenseCategories(); // Bugfix

        model.setProperty("/selectedTab", "expense");

        MessageToast.show("Lifestyle saved");
      },

      _loadExpenseCategories: async function () {
        const lookupModel = this.getView().getModel("lookup");

        const existingData = lookupModel.getProperty("/expenseCategories");
        if (existingData && existingData.length > 0) {
          return;
        }

        try {
          const response = await fetch(
            Config.API_BASE_URL + "/lookups/expense-categories",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load expense categories");
          }

          lookupModel.setProperty("/expenseCategories", data);
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _clearExpenseErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/expense", "");
        model.setProperty("/sectionErrorVisible/expense", false);

        this._setFieldState("expense_amount", "None", "");
      },

      _validateExpenseClientSide: function () {
        const model = this.getView().getModel("form");
        const expense = model.getProperty("/entry/expense");
        const expenses = model.getProperty("/entry/expenses") || [];

        this._clearExpenseErrors();

        const hasCurrentExpenseInput =
          !!expense.amount || !!expense.description || !!expense.spent_at;

        if (!hasCurrentExpenseInput) {
          return true;
        }

        if (
          !expense.amount ||
          Number(expense.amount) <= 0 ||
          isNaN(Number(expense.amount))
        ) {
          this._setFieldState(
            "expense_amount",
            "Error",
            "Current expense amount must be greater than 0"
          );
          model.setProperty(
            "/sectionErrors/expense",
            "Either add the current expense properly or clear it"
          );
          model.setProperty("/sectionErrorVisible/expense", true);
          return false;
        }

        if (!expense.expense_category_id) {
          model.setProperty(
            "/sectionErrors/expense",
            "Current expense category is required"
          );
          model.setProperty("/sectionErrorVisible/expense", true);
          return false;
        }

        return true;
      },

      onSaveExpense: function () {
        const model = this.getView().getModel("form");

        const isValid = this._validateExpenseClientSide();

        if (!isValid) {
          return;
        }

        model.setProperty("/sectionSaved/expense", true);

        model.setProperty("/sectionEnabled/expense", false);
        model.setProperty("/sectionEnabled/lecture", true);

        this._loadStudySubjects();
        this._loadIncompleteLectures();

        model.setProperty("/selectedTab", "lecture");

        MessageToast.show("Expense saved");
      },

      onAddExpense: function () {
        const model = this.getView().getModel("form");
        const expense = model.getProperty("/entry/expense");
        const expenses = model.getProperty("/entry/expenses") || [];

        this._clearExpenseErrors();

        if (
          !expense.amount ||
          Number(expense.amount) <= 0 ||
          isNaN(Number(expense.amount))
        ) {
          this._setFieldState(
            "expense_amount",
            "Error",
            "Expense amount must be greater than 0"
          );
          model.setProperty(
            "/sectionErrors/expense",
            "Expense amount must be greater than 0"
          );
          model.setProperty("/sectionErrorVisible/expense", true);
          return;
        }

        if (!expense.expense_category_id) {
          model.setProperty(
            "/sectionErrors/expense",
            "Expense category is required"
          );
          model.setProperty("/sectionErrorVisible/expense", true);
          return;
        }

        expenses.push({
          expense_category_id: Number(expense.expense_category_id),
          amount: Number(expense.amount),
          description: expense.description || null,
          spent_at: expense.spent_at || null,
        });

        model.setProperty("/entry/expenses", expenses);

        model.setProperty("/entry/expense", {
          expense_category_id: "",
          amount: "",
          description: "",
          spent_at: "",
        });

        MessageToast.show("Expense added");
      },

      onRemoveExpense: function (event) {
        const model = this.getView().getModel("form");
        const path = event.getSource().getBindingContext("form").getPath();
        const index = Number(path.split("/").pop());

        const expenses = model.getProperty("/entry/expenses") || [];
        expenses.splice(index, 1);

        model.setProperty("/entry/expenses", expenses);

        MessageToast.show("Expense removed");
      },

      onSkipExpense: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/entry/expense", {
          expense_category_id: "",
          amount: "",
          description: "",
          spent_at: "",
        });

        model.setProperty("/entry/expenses", []);

        this._clearExpenseErrors();

        model.setProperty("/sectionSaved/expense", true);
        model.setProperty("/sectionEnabled/expense", false);
        model.setProperty("/sectionEnabled/lecture", true);

        this._loadStudySubjects();
        this._loadIncompleteLectures();

        model.setProperty("/selectedTab", "lecture");

        MessageToast.show("Expense skipped");
      },

      _loadStudySubjects: async function () {
        const lookupModel = this.getView().getModel("lookup");

        const existingData = lookupModel.getProperty("/studySubjects");
        if (existingData && existingData.length > 0) {
          return;
        }

        try {
          const response = await fetch(
            Config.API_BASE_URL + "/lookups/study-subjects",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load study subjects");
          }

          lookupModel.setProperty("/studySubjects", data);
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _loadIncompleteLectures: async function () {
        const lookupModel = this.getView().getModel("lookup");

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

          lookupModel.setProperty("/incompleteLectures", data);
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _clearLectureErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/lecture", "");
        model.setProperty("/sectionErrorVisible/lecture", false);

        this._setFieldState("lecture_total_duration_minutes", "None", "");
        this._setFieldState("lecture_watched_minutes", "None", "");
        this._setFieldState("lecture_progress_percent", "None", "");
      },

      _findIncompleteLectureById: function (lectureId) {
        const lookupModel = this.getView().getModel("lookup");
        const incompleteLectures =
          lookupModel.getProperty("/incompleteLectures") || [];

        return incompleteLectures.find(function (item) {
          return String(item.lecture_id) === String(lectureId);
        });
      },

      onLectureInputChange: function () {
        this._calculateLectureProgress();
      },

      onLectureModeChange: function () {
        const model = this.getView().getModel("form");
        const mode = model.getProperty("/entry/lecture/mode");

        model.setProperty("/entry/lecture", {
          mode: mode,
          watch_input_mode: "TODAY",
          lecture_id: "",
          subject_id: "",
          lecture_title: "",
          source_platform: "",
          lecture_url: "",
          total_duration_minutes: "",
          watched_minutes: "",
          progress_percent: "",
          completed_today: false,
          notes: "",
        });

        this._clearLectureErrors();
      },

      _calculateLectureProgress: function () {
        const model = this.getView().getModel("form");
        const lecture = model.getProperty("/entry/lecture");

        const inputMinutes = Number(lecture.watched_minutes || 0);

        if (!inputMinutes || inputMinutes < 0) {
          model.setProperty("/entry/lecture/progress_percent", "");
          model.setProperty("/entry/lecture/completed_today", false);
          return;
        }

        if (lecture.mode === "EXISTING") {
          const existingLecture = this._findIncompleteLectureById(
            lecture.lecture_id
          );

          if (!existingLecture) {
            model.setProperty("/entry/lecture/progress_percent", "");
            model.setProperty("/entry/lecture/completed_today", false);
            return;
          }

          const totalDuration = Number(
            existingLecture.total_duration_minutes || 0
          );
          const alreadyWatched = Number(
            existingLecture.watched_minutes_total || 0
          );

          let newWatchedTotal;

          if (lecture.watch_input_mode === "TOTAL") {
            newWatchedTotal = inputMinutes;
          } else {
            newWatchedTotal = alreadyWatched + inputMinutes;
          }

          if (totalDuration > 0) {
            const progress = Math.min(
              (newWatchedTotal / totalDuration) * 100,
              100
            );
            model.setProperty(
              "/entry/lecture/progress_percent",
              Number(progress.toFixed(2))
            );
            model.setProperty(
              "/entry/lecture/completed_today",
              progress >= 100
            );
          }
        }

        if (lecture.mode === "NEW") {
          const totalDuration = Number(lecture.total_duration_minutes || 0);

          if (totalDuration > 0) {
            let watchedTotal;

            if (lecture.watch_input_mode === "TOTAL") {
              watchedTotal = inputMinutes;
            } else {
              watchedTotal = inputMinutes;
            }

            const progress = Math.min(
              (watchedTotal / totalDuration) * 100,
              100
            );
            model.setProperty(
              "/entry/lecture/progress_percent",
              Number(progress.toFixed(2))
            );
            model.setProperty(
              "/entry/lecture/completed_today",
              progress >= 100
            );
          }
        }
      },

      _getWatchedMinutesForBackend: function (lecture) {
        const inputMinutes = Number(lecture.watched_minutes || 0);

        if (lecture.mode !== "EXISTING") {
          return inputMinutes;
        }

        if (lecture.watch_input_mode !== "TOTAL") {
          return inputMinutes;
        }

        const existingLecture = this._findIncompleteLectureById(
          lecture.lecture_id
        );

        if (!existingLecture) {
          return inputMinutes;
        }

        const alreadyWatched = Number(
          existingLecture.watched_minutes_total || 0
        );
        const todayWatched = inputMinutes - alreadyWatched;

        return todayWatched;
      },

      _validateLectureActivity: function () {
        const model = this.getView().getModel("form");
        const lecture = model.getProperty("/entry/lecture");

        this._clearLectureErrors();

        const hasAnyInput =
          !!lecture.lecture_id ||
          !!lecture.subject_id ||
          !!lecture.lecture_title ||
          !!lecture.source_platform ||
          !!lecture.lecture_url ||
          !!lecture.total_duration_minutes ||
          !!lecture.watched_minutes ||
          !!lecture.notes;

        if (!hasAnyInput) {
          return {
            valid: false,
            empty: true,
          };
        }

        if (lecture.mode === "EXISTING") {
          if (!lecture.lecture_id) {
            model.setProperty(
              "/sectionErrors/lecture",
              "Existing Lecture ID is required"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }

          const existingLecture = this._findIncompleteLectureById(
            lecture.lecture_id
          );

          if (!existingLecture) {
            model.setProperty(
              "/sectionErrors/lecture",
              "Lecture ID is not present in incomplete lectures list"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }
        }

        if (lecture.mode === "NEW") {
          if (!lecture.lecture_title) {
            model.setProperty(
              "/sectionErrors/lecture",
              "New lecture title is required"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }

          if (!lecture.subject_id) {
            model.setProperty(
              "/sectionErrors/lecture",
              "Subject is required for new lecture"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }

          if (
            !lecture.total_duration_minutes ||
            Number(lecture.total_duration_minutes) <= 0
          ) {
            this._setFieldState(
              "lecture_total_duration_minutes",
              "Error",
              "Total duration is required for new lecture"
            );
            model.setProperty(
              "/sectionErrors/lecture",
              "Total duration is required for new lecture"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }
        }

        if (!lecture.watched_minutes || Number(lecture.watched_minutes) <= 0) {
          this._setFieldState(
            "lecture_watched_minutes",
            "Error",
            "Watched minutes input must be greater than 0"
          );
          model.setProperty(
            "/sectionErrors/lecture",
            "Watched minutes input must be greater than 0"
          );
          model.setProperty("/sectionErrorVisible/lecture", true);
          return { valid: false, empty: false };
        }

        if (
          lecture.mode === "EXISTING" &&
          lecture.watch_input_mode === "TOTAL"
        ) {
          const existingLecture = this._findIncompleteLectureById(
            lecture.lecture_id
          );

          if (existingLecture) {
            const alreadyWatched = Number(
              existingLecture.watched_minutes_total || 0
            );
            const inputMinutes = Number(lecture.watched_minutes || 0);
            const totalDuration = Number(
              existingLecture.total_duration_minutes || 0
            );

            if (inputMinutes <= alreadyWatched) {
              model.setProperty(
                "/sectionErrors/lecture",
                "Updated total watched minutes must be greater than already watched minutes"
              );
              model.setProperty("/sectionErrorVisible/lecture", true);
              return { valid: false, empty: false };
            }

            if (inputMinutes > totalDuration) {
              model.setProperty(
                "/sectionErrors/lecture",
                "Updated total watched minutes cannot exceed total duration"
              );
              model.setProperty("/sectionErrorVisible/lecture", true);
              return { valid: false, empty: false };
            }
          }
        }

        if (lecture.mode === "NEW") {
          const inputMinutes = Number(lecture.watched_minutes || 0);
          const totalDuration = Number(lecture.total_duration_minutes || 0);

          if (inputMinutes > totalDuration) {
            model.setProperty(
              "/sectionErrors/lecture",
              "Watched minutes cannot exceed total duration"
            );
            model.setProperty("/sectionErrorVisible/lecture", true);
            return { valid: false, empty: false };
          }
        }

        this._calculateLectureProgress();

        return {
          valid: true,
          empty: false,
        };
      },

      onAddLecture: function () {
        const model = this.getView().getModel("form");
        const lecture = model.getProperty("/entry/lecture");
        const lectures = model.getProperty("/entry/lectures") || [];

        const validation = this._validateLectureActivity();

        if (!validation.valid) {
          return;
        }

        const watchedMinutesForBackend =
          this._getWatchedMinutesForBackend(lecture);

        if (!watchedMinutesForBackend || watchedMinutesForBackend <= 0) {
          model.setProperty(
            "/sectionErrors/lecture",
            "Calculated watched minutes for backend must be greater than 0"
          );
          model.setProperty("/sectionErrorVisible/lecture", true);
          return;
        }

        lectures.push({
          lecture_id:
            lecture.mode === "EXISTING" ? Number(lecture.lecture_id) : null,
          subject_id:
            lecture.mode === "NEW" ? Number(lecture.subject_id) : null,
          lecture_title: lecture.mode === "NEW" ? lecture.lecture_title : null,
          source_platform:
            lecture.mode === "NEW" ? lecture.source_platform || null : null,
          lecture_url:
            lecture.mode === "NEW" ? lecture.lecture_url || null : null,
          total_duration_minutes:
            lecture.mode === "NEW"
              ? Number(lecture.total_duration_minutes)
              : null,
          watched_minutes: watchedMinutesForBackend,
          progress_percent: lecture.progress_percent
            ? Number(lecture.progress_percent)
            : null,
          completed_today: lecture.completed_today,
          notes: lecture.notes || null,
        });

        model.setProperty("/entry/lectures", lectures);

        model.setProperty("/entry/lecture", {
          mode: "NEW",
          watch_input_mode: "TODAY",
          lecture_id: "",
          subject_id: "",
          lecture_title: "",
          source_platform: "",
          lecture_url: "",
          total_duration_minutes: "",
          watched_minutes: "",
          progress_percent: "",
          completed_today: false,
          notes: "",
        });

        this._clearLectureErrors();

        MessageToast.show("Lecture activity added");
      },

      onRemoveLecture: function (event) {
        const model = this.getView().getModel("form");
        const path = event.getSource().getBindingContext("form").getPath();
        const index = Number(path.split("/").pop());

        const lectures = model.getProperty("/entry/lectures") || [];
        lectures.splice(index, 1);

        model.setProperty("/entry/lectures", lectures);

        MessageToast.show("Lecture activity removed");
      },

      onSaveLecture: function () {
        const model = this.getView().getModel("form");
        const currentLecture = model.getProperty("/entry/lecture");

        const hasUnaddedInput =
          !!currentLecture.lecture_id ||
          !!currentLecture.subject_id ||
          !!currentLecture.lecture_title ||
          !!currentLecture.source_platform ||
          !!currentLecture.lecture_url ||
          !!currentLecture.total_duration_minutes ||
          !!currentLecture.watched_minutes ||
          !!currentLecture.notes;

        if (hasUnaddedInput) {
          model.setProperty(
            "/sectionErrors/lecture",
            "You have unadded lecture input. Click Add Lecture Activity or clear the fields."
          );
          model.setProperty("/sectionErrorVisible/lecture", true);
          return;
        }

        this._clearLectureErrors();

        model.setProperty("/sectionSaved/lecture", true);

        model.setProperty("/sectionEnabled/lecture", false);
        model.setProperty("/sectionEnabled/coding", true);

        this._loadCodingPlatforms();

        model.setProperty("/selectedTab", "coding");

        MessageToast.show("Lecture saved");
      },

      onSkipLecture: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/entry/lecture", {
          mode: "NEW",
          watch_input_mode: "TODAY",
          lecture_id: "",
          subject_id: "",
          lecture_title: "",
          source_platform: "",
          lecture_url: "",
          total_duration_minutes: "",
          watched_minutes: "",
          progress_percent: "",
          completed_today: false,
          notes: "",
        });

        model.setProperty("/entry/lectures", []);

        this._clearLectureErrors();

        model.setProperty("/sectionSaved/lecture", true);
        model.setProperty("/sectionEnabled/lecture", false);
        model.setProperty("/sectionEnabled/coding", true);

        this._loadCodingPlatforms();

        model.setProperty("/selectedTab", "coding");

        MessageToast.show("Lecture skipped");
      },

      _loadCodingPlatforms: async function () {
        const lookupModel = this.getView().getModel("lookup");

        const existingData = lookupModel.getProperty("/codingPlatforms");
        if (existingData && existingData.length > 0) {
          return;
        }

        try {
          const response = await fetch(
            Config.API_BASE_URL + "/lookups/coding-platforms",
            {
              method: "GET",
              headers: Auth.getAuthHeaders(),
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to load coding platforms");
          }

          lookupModel.setProperty("/codingPlatforms", data);
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _clearCodingErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/coding", "");
        model.setProperty("/sectionErrorVisible/coding", false);

        this._setFieldState("coding_problem_name", "None", "");
      },

      _validateCodingProblem: function () {
        const model = this.getView().getModel("form");
        const coding = model.getProperty("/entry/coding");

        this._clearCodingErrors();

        const hasAnyInput =
          !!coding.platform_id ||
          !!coding.problem_name ||
          !!coding.problem_url ||
          !!coding.topic ||
          !!coding.notes;

        if (!hasAnyInput) {
          return {
            valid: false,
            empty: true,
          };
        }

        if (!coding.problem_name) {
          this._setFieldState(
            "coding_problem_name",
            "Error",
            "Problem name is required"
          );
          model.setProperty(
            "/sectionErrors/coding",
            "Problem name is required"
          );
          model.setProperty("/sectionErrorVisible/coding", true);
          return {
            valid: false,
            empty: false,
          };
        }

        return {
          valid: true,
          empty: false,
        };
      },

      onAddCodingProblem: function () {
        const model = this.getView().getModel("form");
        const coding = model.getProperty("/entry/coding");
        const codingProblems =
          model.getProperty("/entry/coding_problems") || [];

        const validation = this._validateCodingProblem();

        if (!validation.valid) {
          return;
        }

        codingProblems.push({
          platform_id: coding.platform_id ? Number(coding.platform_id) : null,
          problem_name: coding.problem_name,
          problem_url: coding.problem_url || null,
          difficulty: coding.difficulty || "UNKNOWN",
          topic: coding.topic || null,
          solved: coding.solved,
          notes: coding.notes || null,
        });

        model.setProperty("/entry/coding_problems", codingProblems);

        model.setProperty("/entry/coding", {
          platform_id: "",
          problem_name: "",
          problem_url: "",
          difficulty: "UNKNOWN",
          topic: "",
          solved: true,
          notes: "",
        });

        this._clearCodingErrors();

        MessageToast.show("Coding problem added");
      },

      onRemoveCodingProblem: function (event) {
        const model = this.getView().getModel("form");
        const path = event.getSource().getBindingContext("form").getPath();
        const index = Number(path.split("/").pop());

        const codingProblems =
          model.getProperty("/entry/coding_problems") || [];
        codingProblems.splice(index, 1);

        model.setProperty("/entry/coding_problems", codingProblems);

        MessageToast.show("Coding problem removed");
      },

      onSaveCoding: function () {
        const model = this.getView().getModel("form");
        const coding = model.getProperty("/entry/coding");

        const hasUnaddedInput =
          !!coding.platform_id ||
          !!coding.problem_name ||
          !!coding.problem_url ||
          !!coding.topic ||
          !!coding.notes;

        if (hasUnaddedInput) {
          model.setProperty(
            "/sectionErrors/coding",
            "You have unadded coding input. Click Add Coding Problem or clear the fields."
          );
          model.setProperty("/sectionErrorVisible/coding", true);
          return;
        }

        this._clearCodingErrors();

        model.setProperty("/sectionSaved/coding", true);
        model.setProperty("/sectionEnabled/coding", false);
        model.setProperty("/sectionEnabled/journal", true);
        model.setProperty("/selectedTab", "journal");

        MessageToast.show("Coding saved");
      },

      onSkipCoding: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/entry/coding", {
          platform_id: "",
          problem_name: "",
          problem_url: "",
          difficulty: "UNKNOWN",
          topic: "",
          solved: true,
          notes: "",
        });

        model.setProperty("/entry/coding_problems", []);

        this._clearCodingErrors();

        model.setProperty("/sectionSaved/coding", true);
        model.setProperty("/sectionEnabled/coding", false);
        model.setProperty("/sectionEnabled/journal", true);
        model.setProperty("/selectedTab", "journal");

        MessageToast.show("Coding skipped");
      },

      _clearJournalErrors: function () {
        const model = this.getView().getModel("form");

        model.setProperty("/sectionErrors/journal", "");
        model.setProperty("/sectionErrorVisible/journal", false);

        this._setFieldState("diet_notes", "None", "");
        this._setFieldState("office_work_notes", "None", "");
        this._setFieldState("general_notes", "None", "");
      },

      _validateJournal: function () {
        const model = this.getView().getModel("form");
        const entry = model.getProperty("/entry");

        let isValid = true;
        let errors = [];

        this._clearJournalErrors();

        if (!entry.diet_notes || entry.diet_notes.trim() === "") {
          this._setFieldState("diet_notes", "Error", "Diet notes are required");
          errors.push("Diet notes are required");
          isValid = false;
        }

        if (!entry.office_work_notes || entry.office_work_notes.trim() === "") {
          this._setFieldState(
            "office_work_notes",
            "Error",
            "Office work notes are required"
          );
          errors.push("Office work notes are required");
          isValid = false;
        }

        if (!entry.general_notes || entry.general_notes.trim() === "") {
          this._setFieldState(
            "general_notes",
            "Error",
            "General notes are required"
          );
          errors.push("General notes are required");
          isValid = false;
        }

        if (!entry.self_productivity_score) {
          errors.push("Self productivity score is required");
          isValid = false;
        }

        if (!entry.office_productivity_score) {
          errors.push("Office productivity score is required");
          isValid = false;
        }

        if (!entry.day_quality_score) {
          errors.push("Day quality score is required");
          isValid = false;
        }

        if (!isValid) {
          model.setProperty("/sectionErrors/journal", errors.join(". "));
          model.setProperty("/sectionErrorVisible/journal", true);
        }

        return isValid;
      },

      onSaveJournal: function () {
        const model = this.getView().getModel("form");

        const isValid = this._validateJournal();

        if (!isValid) {
          return;
        }

        model.setProperty("/sectionSaved/journal", true);
        model.setProperty("/sectionEnabled/journal", false);

        MessageToast.show("Journal saved. Ready for preview.");

        this._openPreviewDialog();
      },

      _toNumberOrNull: function (value) {
        if (value === "" || value === null || value === undefined) {
          return null;
        }

        const numberValue = Number(value);

        if (isNaN(numberValue)) {
          return null;
        }

        return numberValue;
      },

      _toIntOrDefault: function (value, defaultValue) {
        if (value === "" || value === null || value === undefined) {
          return defaultValue;
        }

        const numberValue = parseInt(value, 10);

        if (isNaN(numberValue)) {
          return defaultValue;
        }

        return numberValue;
      },

      _validateAllSectionsSaved: function () {
        const model = this.getView().getModel("form");
        const sectionSaved = model.getProperty("/sectionSaved");

        if (!sectionSaved.dayInfo) {
          throw new Error("Day Info is not saved");
        }

        if (!sectionSaved.lifestyle) {
          throw new Error("Lifestyle is not saved");
        }

        if (!sectionSaved.expense) {
          throw new Error("Expense is not saved or skipped");
        }

        if (!sectionSaved.lecture) {
          throw new Error("Lecture is not saved or skipped");
        }

        if (!sectionSaved.coding) {
          throw new Error("Coding is not saved or skipped");
        }

        if (!sectionSaved.journal) {
          throw new Error("Journal is not saved");
        }
      },

      _buildFinalPayload: function () {
        this._validateAllSectionsSaved();

        const entry = this.getView().getModel("form").getProperty("/entry");

        return {
          entry_date: entry.entry_date,
          wake_up_time: entry.wake_up_time || null,
          brush_time: entry.brush_time || null,
          breakfast_time: entry.breakfast_time || null,
          lunch_time: entry.lunch_time || null,
          dinner_time: entry.dinner_time || null,
          gym_done: entry.gym_done,
          self_productivity_score: this._toNumberOrNull(
            entry.self_productivity_score
          ),
          office_productivity_score: this._toNumberOrNull(
            entry.office_productivity_score
          ),
          day_quality_score: this._toNumberOrNull(entry.day_quality_score),
          primary_location_id: this._toNumberOrNull(entry.primary_location_id),

          prayer_rounds: this._toIntOrDefault(entry.prayer_rounds, 0),
          body_weight_kg: this._toNumberOrNull(entry.body_weight_kg),
          masturbation_count: this._toIntOrDefault(entry.masturbation_count, 0),
          screen_time_minutes: this._toNumberOrNull(entry.screen_time_minutes),
          short_video_minutes: this._toNumberOrNull(entry.short_video_minutes), 
          hours_slept_during_day: this._toNumberOrNull(
            entry.hours_slept_during_day
          ),
          // short_video_count_estimate: null, // Deprecated Column
          short_video_count_estimate: this._toNumberOrNull(
            entry.short_video_count_estimate
          ),

          diet_notes: entry.diet_notes || null,
          office_work_notes: entry.office_work_notes || null,
          general_notes: entry.general_notes || null,
          personal_goals_notes: entry.personal_goals_notes || null,
          browser_daily_analytics_id: this._toNumberOrNull(
            entry.browser_daily_analytics_id
          ),

          expenses: entry.expenses || [],
          lectures: entry.lectures || [],
          coding_problems: entry.coding_problems || [],
        };
      },

      _openPreviewDialog: async function () {
        try {
          const payload = this._buildFinalPayload();

          const previewModel = this.getView().getModel("preview");
          previewModel.setProperty("/payload", payload);
          previewModel.setProperty(
            "/payloadText",
            JSON.stringify(payload, null, 4)
          );

          if (!this._previewDialog) {
            this._previewDialog = await Fragment.load({
              id: this.getView().getId(),
              name: "lifeledgerui1.fragment.PreviewEntryDialog",
              controller: this,
            });

            this.getView().addDependent(this._previewDialog);
          }

          this._previewDialog.open();
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onCancelPreview: function () {
        if (this._previewDialog) {
          this._previewDialog.close();
        }
      },

      onSubmitFinalEntry: async function () {
        try {
          const previewModel = this.getView().getModel("preview");
          const payload = previewModel.getProperty("/payload");

          if (!payload) {
            throw new Error("No payload available for submission");
          }

          const response = await fetch(Config.API_BASE_URL + "/daily-entries", {
            method: "POST",
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify(payload),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to submit daily entry");
          }

          MessageBox.success("Daily entry submitted successfully", {
            onClose: function () {
              if (this._previewDialog) {
                this._previewDialog.close();
              }

              const today = this._getTodayDate();

              if (payload.entry_date === today) {
                MessageToast.show(
                  "Today's entry submitted successfully. Opening Home."
                );
                this.getOwnerComponent().getRouter().navTo("Home");
              } else {
                MessageToast.show(
                  "Previous date entry saved. Today's entry is still pending."
                );
                this._resetFormForNextEntry();
              }
            }.bind(this),
          });
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      _resetFormForNextEntry: function () {
        this._initModels();
        this._loadLocations();

        // MessageToast.show(
        //   "Previous date entry saved. You can now enter another date."
        // );
      },

      _canLeaveToOtherApps: async function () {
        const response = await fetch(
          Config.API_BASE_URL + "/daily-entries/today",
          {
            method: "GET",
            headers: Auth.getAuthHeaders(),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Failed to check today's entry");
        }

        if (data.exists !== true) {
          MessageToast.show(
            "Please check other apps after filling today's entry.",
            {
              duration: 5000,
              width: "30em",
            }
          );
          return false;
        }

        return true;
      },

      onOpenHome: async function () {
        try {
          const canLeave = await this._canLeaveToOtherApps();

          if (!canLeave) {
            return;
          }

          this.getOwnerComponent().getRouter().navTo("Home");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onOpenList: async function () {
        try {
          const canLeave = await this._canLeaveToOtherApps();

          if (!canLeave) {
            return;
          }

          this.getOwnerComponent().getRouter().navTo("DailyEntryList");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      // ---------------------------------------------------------------------------------------------------------------------------------
      // ---------------------------------------------------------------------------------------------------------------------------------
      // ---------------------------------------------------------------------------------------------------------------------------------
    });
  }
);
