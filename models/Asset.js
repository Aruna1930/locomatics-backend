const mongoose = require('mongoose');

// This is the "Blueprint" for every valve manufactured since 1989
const AssetSchema = new mongoose.Schema({
    serialID: { type: String, required: true, unique: true }, // The QR Code ID
    productName: { type: String, required: true },
    manufactureYear: { type: Number, default: 1989 }, 
    lastServiceDate: { type: Number, required: true },
    MTBF: { type: Number, default: 5 },
    degradationFactor: { type: Number, default: 1.0 },
    patentInfo: { type: String, default: "Universal Air Brake Valve" },
    
    // --- NEW FIELD FOR MODULE 4: EXPERT KNOWLEDGE ---
    maintenanceTips: { 
        type: [String], 
        default: ["Check seal for leaks", "Calibrate pressure valve", "Verify test bench parameters"] 
    }
});

module.exports = mongoose.model('Asset', AssetSchema);