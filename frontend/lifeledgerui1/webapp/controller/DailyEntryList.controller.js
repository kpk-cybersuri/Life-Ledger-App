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
        this._initFormModel();
        this._loadLookups();


        // REALISED MY MISTAKE:
        // PASTED OLD DAILYENTRYFORM CONTROLLER LOGIC HERE INSIDE DAILYENTRYLIST INSTEAD OF ITS OWN FILE

      },

      _getTodayDate: function () {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      },

      _initFormModel: function () {
        const formData = {
          entry_date: this._getTodayDate(),
          wake_up_time: "",
          gym_done: false,
          primary_location_id: "",
          prayer_rounds: 0,
          masturbation_count: 0,
          screen_time_minutes: "",
          short_video_minutes: "",
          short_video_count_estimate: "",
          diet_notes: "",
          office_work_notes: "",
          general_notes: "",

          expense: {
            expense_category_id: "",
            amount: "",
            description: "",
            spent_at: "",
          },

          lecture: {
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

          coding: {
            platform_id: "",
            problem_name: "",
            problem_url: "",
            difficulty: "UNKNOWN",
            topic: "",
            solved: true,
            notes: "",
          },
        };

        this.getView().setModel(new JSONModel(formData), "form");
      },

      _loadLookups: async function () {
        try {
          const lookupModel = new JSONModel({
            locations: [],
            expenseCategories: [],
            studySubjects: [],
            codingPlatforms: [],
            lectures: [],
          });

          this.getView().setModel(lookupModel, "lookup");

          const headers = Auth.getAuthHeaders();

          const [
            locationsRes,
            expenseCategoriesRes,
            studySubjectsRes,
            codingPlatformsRes,
            lecturesRes,
          ] = await Promise.all([
            fetch(Config.API_BASE_URL + "/lookups/locations", { headers }),
            fetch(Config.API_BASE_URL + "/lookups/expense-categories", {
              headers,
            }),
            fetch(Config.API_BASE_URL + "/lookups/study-subjects", { headers }),
            fetch(Config.API_BASE_URL + "/lookups/coding-platforms", {
              headers,
            }),
            fetch(Config.API_BASE_URL + "/lectures", { headers }),
          ]);

          if (
            !locationsRes.ok ||
            !expenseCategoriesRes.ok ||
            !studySubjectsRes.ok ||
            !codingPlatformsRes.ok ||
            !lecturesRes.ok
          ) {
            throw new Error("Failed to load lookup data");
          }

          const locations = await locationsRes.json();
          const expenseCategories = await expenseCategoriesRes.json();
          const studySubjects = await studySubjectsRes.json();
          const codingPlatforms = await codingPlatformsRes.json();
          const lectures = await lecturesRes.json();

          lookupModel.setData({
            locations: locations,
            expenseCategories: expenseCategories,
            studySubjects: studySubjects,
            codingPlatforms: codingPlatforms,
            lectures: lectures,
          });
        } catch (error) {
          MessageBox.error(error.message);
        }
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

      _buildExpensePayload: function (formData) {
        const expense = formData.expense;

        if (!expense.amount && !expense.description) {
          return [];
        }

        return [
          {
            expense_category_id: this._toNumberOrNull(
              expense.expense_category_id
            ),
            amount: Number(expense.amount || 0),
            description: expense.description || null,
            spent_at: expense.spent_at || null,
          },
        ];
      },

      _buildLecturePayload: function (formData) {
        const lecture = formData.lecture;

        const hasExistingLecture = !!lecture.lecture_id;
        const hasNewLecture = !!lecture.lecture_title;
        const hasLectureLog =
          !!lecture.watched_minutes ||
          !!lecture.progress_percent ||
          !!lecture.notes;

        if (!hasExistingLecture && !hasNewLecture && !hasLectureLog) {
          return [];
        }

        if (!hasExistingLecture && !hasNewLecture) {
          throw new Error(
            "Select an existing lecture or enter a new lecture title"
          );
        }

        if (!lecture.watched_minutes && !lecture.progress_percent) {
          throw new Error(
            "Enter watched minutes or progress percent for lecture"
          );
        }

        const payload = {
          lecture_id: this._toNumberOrNull(lecture.lecture_id),
          subject_id: this._toNumberOrNull(lecture.subject_id),
          lecture_title: lecture.lecture_title || null,
          source_platform: lecture.source_platform || null,
          lecture_url: lecture.lecture_url || null,
          total_duration_minutes: this._toNumberOrNull(
            lecture.total_duration_minutes
          ),
          watched_minutes: this._toNumberOrNull(lecture.watched_minutes),
          progress_percent: this._toNumberOrNull(lecture.progress_percent),
          completed_today: lecture.completed_today,
          notes: lecture.notes || null,
        };

        return [payload];
      },

      _buildCodingPayload: function (formData) {
        const coding = formData.coding;

        if (!coding.problem_name) {
          return [];
        }

        return [
          {
            platform_id: this._toNumberOrNull(coding.platform_id),
            problem_name: coding.problem_name,
            problem_url: coding.problem_url || null,
            difficulty: coding.difficulty || "UNKNOWN",
            topic: coding.topic || null,
            solved: coding.solved,
            notes: coding.notes || null,
          },
        ];
      },

      _buildPayload: function () {
        const formData = this.getView().getModel("form").getData();

        if (!formData.entry_date) {
          throw new Error("Entry date is required");
        }

        return {
          entry_date: formData.entry_date,
          wake_up_time: formData.wake_up_time || null,
          gym_done: formData.gym_done,
          primary_location_id: this._toNumberOrNull(
            formData.primary_location_id
          ),
          prayer_rounds: this._toIntOrDefault(formData.prayer_rounds, 0),
          masturbation_count: this._toIntOrDefault(
            formData.masturbation_count,
            0
          ),
          screen_time_minutes: this._toNumberOrNull(
            formData.screen_time_minutes
          ),
          short_video_minutes: this._toNumberOrNull(
            formData.short_video_minutes
          ),
          short_video_count_estimate: this._toNumberOrNull(
            formData.short_video_count_estimate
          ),
          diet_notes: formData.diet_notes || null,
          office_work_notes: formData.office_work_notes || null,
          general_notes: formData.general_notes || null,

          expenses: this._buildExpensePayload(formData),
          lectures: this._buildLecturePayload(formData),
          coding_problems: this._buildCodingPayload(formData),
        };
      },

      onSubmit: async function () {
        try {
          const payload = this._buildPayload();

          const response = await fetch(Config.API_BASE_URL + "/daily-entries", {
            method: "POST",
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify(payload),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Failed to create daily entry");
          }

          MessageToast.show("Daily entry saved successfully");

          this.getOwnerComponent().getRouter().navTo("DailyEntryList");
        } catch (error) {
          MessageBox.error(error.message);
        }
      },

      onGoToList: function () {
        this.getOwnerComponent().getRouter().navTo("DailyEntryList");
      },

      onLogoutMini: function () {
        Auth.clearToken();
        this.getOwnerComponent().getRouter().navTo("Login");
      },
    });
  }
);
