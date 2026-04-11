// 1. IMPORTS & SETUP
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); 
require('dotenv').config(); 

const app = express();
app.use(express.json());
app.use(cors()); 

// 2. DATABASE CONNECTION
const cloudURI = process.env.MONGO_URI || "mongodb+srv://arunaru0827_db_user:Naveen123@cluster0.ccmy61n.mongodb.net/locomatics?retryWrites=true&w=majority";

mongoose.connect(cloudURI)
    .then(() => console.log("✅ SUCCESS: Locomatics Cloud Database is LIVE!"))
    .catch(err => console.log("❌ CONNECTION ERROR:", err));

// 3. MODELS (Defined here for simplicity in single-file deployment)
const assetSchema = new mongoose.Schema({
    serialID: { type: String, required: true, unique: true },
    productName: String,
    manufactureYear: Number,
    lastServiceDate: Number,
    MTBF: Number,
    degradationFactor: Number,
    maintenanceTips: [String]
});
const Asset = mongoose.models.Asset || mongoose.model('Asset', assetSchema);

const querySchema = new mongoose.Schema({
    assetId: String,
    technicianName: String,
    question: String,
    adminReply: { type: String, default: "Pending Expert Review" },
    status: { type: String, default: "Open" },
    timestamp: { type: Date, default: Date.now }
});
const Query = mongoose.models.Query || mongoose.model('Query', querySchema);

const maintenanceLogSchema = new mongoose.Schema({
    assetId: String,
    statusFound: String,
    technician: String,
    inspectionDate: { type: Date, default: Date.now }
});
const MaintenanceLog = mongoose.models.MaintenanceLog || mongoose.model('MaintenanceLog', maintenanceLogSchema);

// 4. ROUTES

// Welcome Route (Prevents "Cannot GET /")
app.get('/', (req, res) => {
    res.send('🚀 LOCOMATICS BACKEND IS LIVE ON RENDER!');
});

// ADD NEW ASSET (The route you needed for Postman)
app.post('/add-asset', async (req, res) => {
    try {
        const newAsset = new Asset(req.body);
        await newAsset.save();
        res.status(201).json({ message: "Asset added successfully", data: newAsset });
    } catch (error) {
        res.status(400).json({ message: "Error adding asset. ID might already exist.", error });
    }
});

// QR SEARCH & PREDICTIVE LOGIC (Module 2 & 3)
app.get('/asset/:id', async (req, res) => {
    try {
        const valveId = req.params.id.trim();
        const asset = await Asset.findOne({ serialID: valveId });

        if (!asset) {
            return res.status(404).json({ message: "Valve not found! Check QR code." });
        }

        // PREDICTIVE ENGINE: Tnext = Tlast + (MTBF * Degradation)
        const Tnext = asset.lastServiceDate + (asset.MTBF * asset.degradationFactor);
        const currentYear = new Date().getFullYear();
        const isOverdue = Tnext < currentYear;

        // Auto-Log this scan
        const newLog = new MaintenanceLog({
            assetId: valveId,
            statusFound: isOverdue ? "RED" : "GREEN",
            technician: "Technician_Alpha"
        });
        await newLog.save(); 

        res.json({
            status: "Success",
            details: { id: asset.serialID, name: asset.productName, manufactured: asset.manufactureYear },
            maintenance: {
                predictedNextService: Math.round(Tnext),
                healthStatus: isOverdue ? "🔴 OVERDUE - REPAIR REQUIRED" : "✅ HEALTHY",
                degradation: `${(asset.degradationFactor * 100)}% Efficiency`
            },
            tips: asset.maintenanceTips || ["Follow standard SOP."]
        });
    } catch (error) {
        res.status(500).json({ message: "Server error during scan" });
    }
});

// EXPERT SYSTEM (Module 4)
app.post('/ask-expert', async (req, res) => {
    try {
        const newQuery = new Query(req.body);
        await newQuery.save();
        res.status(201).json({ message: "Query sent to HQ" });
    } catch (error) { res.status(400).json({ message: "Post failed" }); }
});

// 5. START SERVER
const PORT = process.env.PORT || 5000; 
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SERVER RUNNING ON PORT ${PORT}`);
});
