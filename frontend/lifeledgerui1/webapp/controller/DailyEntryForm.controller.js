sap.ui.define([
    "sap/ui/core/mvc/Controller"
], function (Controller) {
    "use strict";

    return Controller.extend("lifeledgerui1.controller.DailyEntryForm", {

        onInit: function () {
            console.log("DailyEntryForm loaded");
        },

        onGoToList: function () {
            this.getOwnerComponent().getRouter().navTo("DailyEntryList");
        }

    });
});