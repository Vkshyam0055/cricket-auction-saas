const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    fatherName: { type: String },
    age: { type: Number },
    mobile: { type: String, required: true },
    city: { type: String },
    role: { type: String, required: true },
    category: { type: String, default: '' },
    basePrice: { type: Number, default: 0 },
    photoUrl: { type: String, default: 'https://via.placeholder.com/150' },
    
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament' }, 

    approvalStatus: { type: String, default: 'Pending' }, 
    source: { type: String, enum: ['Organizer', 'PublicRegistration'], default: 'PublicRegistration' },
    isIcon: { type: Boolean, default: false }, 

    soldTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    soldPrice: { type: Number, default: 0 },
    auctionStatus: { type: String, default: 'Pending' },
    soldAt: { type: Date, default: null },
    unsoldAt: { type: Date, default: null },

    // 🌟 NEW: Dynamic Data Storage (यह ऑब्जेक्ट के रूप में सेव होगा) 🌟
    customData: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} }

}, { timestamps: true });

// Targeted compound indexes for fast player rotation, auction status filtering & squad aggregations
playerSchema.index({ organizer: 1, tournament: 1, auctionStatus: 1, approvalStatus: 1 });
playerSchema.index({ organizer: 1, tournament: 1, auctionStatus: 1, soldTo: 1 });
playerSchema.index({ organizer: 1, tournament: 1, soldTo: 1 });

module.exports = mongoose.model('Player', playerSchema);