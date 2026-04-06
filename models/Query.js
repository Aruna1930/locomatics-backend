const mongoose = require('mongoose');

const QuerySchema = new mongoose.Schema({
    assetId: String,
    technicianName: String,
    question: String,
    adminReply: { type: String, default: "Pending Review" }, // Default state
    status: { type: String, default: "Open" }, // Open or Resolved
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Query', QuerySchema);