// 1. IMPORTS & SETUP
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); 
require('dotenv').config(); 

// Import Models
const Asset = require('./models/Asset'); 
const User = require('./models/User');
const MaintenanceLog = require('./models/MaintenanceLog'); 

const app = express();
app.use(express.json());
app.use(cors()); 

// --- HEALTH CHECK ROUTE ---
app.get('/', (req, res) => {
    res.send('🚀 LOCOMATICS BACKEND IS LIVE ON RENDER!');
});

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

// 2. DATABASE CONNECTION
const cloudURI = process.env.MONGO_URI || "mongodb+srv://arunaru0827_db_user:Naveen123@cluster0.ccmy61n.mongodb.net/locomatics?retryWrites=true&w=majority";

mongoose.connect(cloudURI)
    .then(() => console.log("✅ SUCCESS: Locomatics Cloud Database is LIVE!"))
    .catch(err => console.log("❌ CONNECTION ERROR:", err));

// 3. PREDICTIVE MAINTENANCE ENGINE (Module 3 - Appendix D Validation)
// This route is specifically used for the Postman validation in Figure D.4
app.post('/predict', (req, res) => {
    try {
        const { lastServiceDate, MTBF, degradationFactor } = req.body;
        
        if (!lastServiceDate || !MTBF) {
            return res.status(400).json({ message: "Missing maintenance parameters" });
        }

        // Logic: Tnext = Tlast + (MTBF * Degradation)
        const factor = degradationFactor || 1.2;
        const Tnext = Math.round(Number(lastServiceDate) + (Number(MTBF) * Number(factor)));

        res.json({
            status: "Success",
            prediction: {
                calculatedNextService: Tnext,
                parametersUsed: { lastServiceDate, MTBF, factor }
            }
        });
    } catch (err) {
        res.status(500).json({ message: "Calculation error" });
    }
});

// 4. QR SEARCH & AUTOMATIC AUDIT LOGGING
app.get('/asset/:id', async (req, res) => {
    try {
        const valveId = req.params.id.trim();
        const asset = await Asset.findOne({ serialID: valveId });

        if (!asset) {
            return res.status(404).json({ message: "Valve not found! Check QR code." });
        }

        const latestQuery = await Query.findOne({ assetId: valveId }).sort({ timestamp: -1 });

        // Real-time calculation for Mobile App display
        const Tnext = asset.lastServiceDate + (asset.MTBF * asset.degradationFactor);
        const currentYear = new Date().getFullYear();
        const isOverdue = Tnext < currentYear;

        // Save entry to Maintenance History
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
                predictedNextService: Math.round(Tnext),
                healthStatus: isOverdue ? "🔴 OVERDUE - REPAIR REQUIRED" : "✅ HEALTHY",
                degradation: `${(asset.degradationFactor * 100)}% Efficiency`
            },
            expertGuides: latestQuery && latestQuery.status === "Resolved" 
                ? [`LIVE EXPERT ADVICE: ${latestQuery.adminReply}`, ...(asset.maintenanceTips || [])]
                : (asset.maintenanceTips || ["Standard maintenance protocol applies."])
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

// 6. ADMIN & EXPERT ROUTES
app.get('/queries', async (req, res) => {
    try {
        const allQueries = await Query.find().sort({ timestamp: -1 });
        res.json(allQueries);
    } catch (err) { 
        res.status(500).json({ message: "Internal Server Error" }); 
    }
});

app.post('/ask-expert', async (req, res) => {
    try {
        const newQuery = new Query(req.body);
        await newQuery.save();
        res.status(201).json({ message: "Query dispatched to HQ" });
    } catch (error) {
        res.status(400).json({ message: "Failed to send query" });
    }
});

// 7. USER AUTH ROUTES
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
