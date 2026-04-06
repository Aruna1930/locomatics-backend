// 1. IMPORTS & SETUP
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); // Added CORS to allow your Mobile App to connect easily
require('dotenv').config(); // Load variables from .env file

// Import Models
const Asset = require('./models/Asset'); 
const User = require('./models/User');
const MaintenanceLog = require('./models/MaintenanceLog'); 

const app = express();
app.use(express.json());
app.use(cors()); // Prevents "CORS Policy" errors during mobile testing

// --- SCHEMA FOR EXPERT QUERIES ---
const querySchema = new mongoose.Schema({
    assetId: String,
    technicianName: String,
    question: String,
    adminReply: { type: String, default: "Pending Expert Review" },
    status: { type: String, default: "Open" },
    timestamp: { type: Date, default: Date.now }
});
const Query = mongoose.models.Query || mongoose.model('Query', querySchema);

// 2. DATABASE CONNECTION (Cloud Ready)
// Using process.env.MONGO_URI for security when you move to GitHub/Render
const cloudURI = process.env.MONGO_URI || "mongodb+srv://arunaru0827_db_user:Naveen123@cluster0.ccmy61n.mongodb.net/locomatics?retryWrites=true&w=majority";

mongoose.connect(cloudURI)
    .then(() => console.log("✅ SUCCESS: Locomatics Cloud Database is LIVE!"))
    .catch(err => console.log("❌ CONNECTION ERROR:", err));

// 3. ADMIN DASHBOARD ROUTE
app.get('/queries', async (req, res) => {
    try {
        const allQueries = await Query.find().sort({ timestamp: -1 });
        res.json(allQueries);
    } catch (err) { 
        res.status(500).json({ message: "Internal Server Error" }); 
    }
});

// 4. QR SEARCH, PREDICTIVE LOGIC & HISTORY LOGGING
app.get('/asset/:id', async (req, res) => {
    try {
        const valveId = req.params.id.trim();
        const asset = await Asset.findOne({ serialID: valveId });

        if (!asset) {
            return res.status(404).json({ message: "Valve not found! Check QR code." });
        }

        // FETCH LATEST EXPERT ADVICE
        const latestQuery = await Query.findOne({ assetId: valveId }).sort({ timestamp: -1 });

        // PREDICTIVE ENGINE CALCULATION (Module 3)
        // Formula: Tnext = Tlast_service + (MTBF * Degradation_Factor)
        const Tnext = asset.lastServiceDate + (asset.MTBF * asset.degradationFactor);
        const currentYear = new Date().getFullYear();
        const isOverdue = Tnext < currentYear;

        // AUTOMATIC AUDIT LOGGING (Module 2)
        const newLog = new MaintenanceLog({
            assetId: valveId,
            statusFound: isOverdue ? "RED" : "GREEN",
            technician: "User_Shed_01",
            inspectionDate: new Date()
        });
        await newLog.save(); 

        res.json({
            status: "Success",
            details: {
                id: asset.serialID,
                name: asset.productName,
                manufactured: asset.manufactureYear || 1989
            },
            maintenance: {
                predictedNextService: Math.round(Tnext), // Round for cleaner UI
                healthStatus: isOverdue ? "🔴 OVERDUE - REPAIR REQUIRED" : "✅ HEALTHY",
                degradation: `${(asset.degradationFactor * 100)}% Efficiency`
            },
            expertGuides: latestQuery && latestQuery.status === "Resolved" 
                ? [`LIVE EXPERT ADVICE: ${latestQuery.adminReply}`, ...(asset.maintenanceTips || [])]
                : (asset.maintenanceTips && asset.maintenanceTips.length > 0) 
                    ? asset.maintenanceTips 
                    : ["Standard maintenance protocol applies."]
        });

    } catch (error) {
        res.status(500).json({ message: "Server error during scan" });
    }
});

// 5. FETCH ASSET HISTORY
app.get('/history/:id', async (req, res) => {
    try {
        const history = await MaintenanceLog.find({ assetId: req.params.id.trim() }).sort({ inspectionDate: -1 });
        res.json(history);
    } catch (err) {
        res.status(500).json({ message: "Error fetching history" });
    }
});

// 6. EXPERT CONSULTATION ROUTES (Module 4)
app.post('/ask-expert', async (req, res) => {
    try {
        const newQuery = new Query(req.body);
        await newQuery.save();
        res.status(201).json({ message: "Query dispatched to HQ" });
    } catch (error) {
        res.status(400).json({ message: "Failed to send query" });
    }
});

app.post('/reply-query/:id', async (req, res) => {
    try {
        const { reply } = req.body;
        await Query.findByIdAndUpdate(req.params.id, { 
            adminReply: reply, 
            status: "Resolved" 
        });
        res.json({ message: "Reply updated successfully" });
    } catch (error) {
        res.status(400).json({ message: "Error updating reply" });
    }
});

// 7. USER AUTH ROUTES (Module 1)
app.post('/signup', async (req, res) => {
    try {
        const newUser = new User(req.body);
        await newUser.save();
        res.status(201).json({ message: "User Registered Successfully!" });
    } catch (error) { res.status(400).json({ message: "Registration failed" }); }
});

app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username, password });
        if (!user) return res.status(401).json({ message: "Invalid Credentials" });
        res.json({ message: "Login Successful", user });
    } catch (error) { res.status(500).json({ message: "Login error" }); }
});

// 8. START SERVER
const PORT = process.env.PORT || 5000; 
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 LOCOMATICS SERVER IS LIVE ON PORT ${PORT}`);
});