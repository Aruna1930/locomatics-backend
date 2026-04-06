const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema({
    assetId: { type: String, required: true },
    technician: { type: String, default: "User_Shed_01" },
    inspectionDate: { type: Date, default: Date.now },
    statusFound: String, // e.g., "Healthy" or "Overdue"
    actionTaken: { type: String, default: "Routine Inspection" }
});

module.exports = mongoose.model('MaintenanceLog', LogSchema);