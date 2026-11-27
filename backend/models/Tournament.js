const mongoose = require('mongoose');
const { DEFAULT_AUTO_INCREMENT_SLABS } = require('../utils/autoIncrement');

const autoIncrementSlabSchema = new mongoose.Schema({
    fromPercentage: { type: Number, required: true },
    toPercentage: { type: Number, required: true },
    incrementPercentage: { type: Number, required: true }
}, { _id: false });

const broadcastSponsorSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 80 },
    logoUrl: { type: String, required: true, trim: true },
    label: { type: String, default: '', trim: true, maxlength: 60 },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
}, { _id: true });

const tournamentSchema = new mongoose.Schema({
    name: { type: String, required: true },
    logoUrl: { type: String, default: '' },
    
    // 🌟 NEW: Tournament Poster for Popup & Facebook Style Cover
    tournamentPoster: { type: String, default: '' },
    
    venue: { type: String, default: '' },
    
    // 🌟 NEW: Default Team Budget & Min Players
    teamBudget: { type: Number, default: 50000000 },
    minPlayersPerTeam: { type: Number, default: 15 },

    bidButton1: { type: Number, default: 500 },
    bidButton2: { type: Number, default: 1000 },
    bidButton3: { type: Number, default: 5000 },
    biddingButtonsCount: { type: Number, default: 3 },
    autoIncrementSlabs: {
        type: [autoIncrementSlabSchema],
        default: () => DEFAULT_AUTO_INCREMENT_SLABS.map(s => ({ ...s }))
    },
    isRegistrationOpen: { type: Boolean, default: true },
    isPublicLiveEnabled: { type: Boolean, default: true },
    
    customFields: [{
        label: { type: String, required: true }, 
        type: { type: String, enum: ['text', 'number', 'dropdown', 'file', 'checkbox'], required: true },
        required: { type: Boolean, default: false },
        options: [{ type: String }] 
    }],

    upiQrUrl: { type: String, default: '' },
    upiId: { type: String, default: '' },
    paymentMessage: { type: String, default: '' },
    liveScreenConfig: {
        displayMode: { type: String, enum: ['day', 'night', 'projector'], default: 'night' },
        layout: { type: String, enum: ['classic', 'split', 'spotlight', 'broadcast'], default: 'classic' },
        photoSize: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
        screenView: { type: String, enum: ['live', 'break'], default: 'live' },
        breakView: { type: String, enum: ['teams-dashboard', 'squad-list', 'tournament-summary', 'top-biddings'], default: 'teams-dashboard' },
        selectedSquadTeam: { type: mongoose.Schema.Types.Mixed, default: null },
        version: { type: Number, default: 0 },
        updatedAtMs: { type: Number, default: 0 }
    },

    isBroadcastEnabled: { type: Boolean, default: true },
    broadcastStreamToken: { type: String, default: null, select: false },
    broadcastConfig: {
        themeId: { type: String, default: 'stage-classic' },
        activeScene: {
            type: String,
            enum: ['live', 'team-budget', 'summary', 'break', 'clean-camera'],
            default: 'live'
        },
        showTicker: { type: Boolean, default: true },
        showSponsors: { type: Boolean, default: true },
        showLowerThird: { type: Boolean, default: true },
        showPoolStats: { type: Boolean, default: true },
        sponsorRotationSec: { type: Number, default: 8, min: 3, max: 60 },
        version: { type: Number, default: 0 },
        updatedAtMs: { type: Number, default: 0 }
    },
    sponsors: { type: [broadcastSponsorSchema], default: [] },

    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Tournament', tournamentSchema);