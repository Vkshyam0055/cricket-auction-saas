const mongoose = require('mongoose');

const PLAN_NAMES = ['Free', 'Basic', 'Pro'];

const planSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      enum: PLAN_NAMES
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    subtitle: {
      type: String,
      trim: true,
      default: ''
    },
    // -1 means unlimited teams
    teamLimit: {
      type: Number,
      required: true,
      default: 3
    },
    // -1 means unlimited players
    playerLimit: {
      type: Number,
      required: true,
      default: 50
    },
    canPublicRegistration: {
      type: Boolean,
      required: true,
      default: false
    },
    canViewTeams: {
      type: Boolean,
      required: true,
      default: false
    },
    canLiveScreen: {
      type: Boolean,
      required: true,
      default: true
    },
    canCustomFields: {
      type: Boolean,
      required: true,
      default: false
    },
    canRemoteBidding: {
      type: Boolean,
      required: true,
      default: false
    },
    canLiveStreaming: {
      type: Boolean,
      required: true,
      default: true
    },
    features: {
      type: [String],
      default: []
    },
    isPopular: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', planSchema);