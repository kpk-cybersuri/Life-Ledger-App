sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "lifeledgerui1/model/auth"
], function (Controller, Auth) {
    "use strict";

    return Controller.extend("lifeledgerui1.controller.DailyEntryList", {

        onInit: function () {
            console.log("DailyEntryList loaded");
        },

        onLogout: function () {
            Auth.clearToken();
            this.getOwnerComponent().getRouter().navTo("Login");
        }

    });
});