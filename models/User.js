const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // In a real app, we would hash this!
    role: { type: String, enum: ['Admin', 'Technician'], default: 'Technician' },
    shedLocation: { type: String, default: 'Hosur' }
});

module.exports = mongoose.model('User', UserSchema);