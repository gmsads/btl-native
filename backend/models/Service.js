// models/Service.js - COMPLETE FIXED VERSION
const mongoose = require('mongoose');

// Create Service Schema
const serviceSchema = new mongoose.Schema(
{
  businessName: { type: String, required: true, trim: true },
  ownerName: { type: String, required: true, trim: true },
  
  serviceType: {
    type: String,
    required: true,
    enum: [
      'mobile-vans', 'look-walkers', 'try-cycle', 'auto-booming',
      'auto-stickers', 'auto-tops', 'rounds', 'digital-wall-poster',
      'pole-boards', 'no-parking-boards', 'other'
    ]
  },
  
  customServiceType: { type: String, trim: true },
  description: { type: String, required: true },
  contactNumber: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },

  location: {
    type: { type: String, enum: ['automatic', 'manual'], default: 'manual' },
    coordinates: { lat: { type: Number, default: null }, lng: { type: Number, default: null } },
    address: { type: String }
  },

  additionalLocations: [{
    type: { type: String, enum: ['automatic', 'manual'], default: 'manual' },
    coordinates: { lat: Number, lng: Number },
    address: String
  }],

  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'cancelled', 'in_progress', 'assigned'],
    default: 'pending'
  },

  images: [{
    url: String,
    public_id: String,
    caption: String,
    takenAt: { type: Date, default: Date.now },
    originalName: String,
    source: { type: String, enum: ['camera', 'gallery', 'folder', 'bulk', 'upload'], default: 'upload' },
    latitude: Number,
    longitude: Number,
    locationAddress: String,
    location: { lat: Number, lng: Number, address: String },
    size: Number,
    mimetype: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now }
  }],

  meterReadings: [{
    date: { type: Date, required: true, default: Date.now },
    dayNumber: { type: Number, required: true, min: 1 },
    startReading: { type: Number, required: true, min: 0 },
    endReading: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'km' },
    location: {
      type: { type: String, enum: ['automatic', 'manual'], default: 'automatic' },
      coordinates: { lat: Number, lng: Number },
      address: String
    },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  }],

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  startDate: { type: Date, required: true },
  endDate: { type: Date },
  completionDate: { type: Date }
},
{ timestamps: true }
);

// **CRITICAL FIX: Single pre-save hook with NO 'next' parameter**
serviceSchema.pre('save', function() {
  // Check if endDate exists and is before startDate
  if (this.endDate && this.startDate) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    
    if (end <= start) {
      throw new Error('End date must be after start date');
    }
  }
  
  // Just return - don't call next()
  return;
});

// Add pre-update hook for findOneAndUpdate operations
serviceSchema.pre('findOneAndUpdate', function() {
  const update = this.getUpdate();
  
  // Check for date updates
  const endDate = update.endDate || (update.$set && update.$set.endDate);
  const startDate = update.startDate || (update.$set && update.$set.startDate);
  
  if (endDate && startDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end <= start) {
      throw new Error('End date must be after start date');
    }
  }
  
  return;
});

module.exports = mongoose.model('Service', serviceSchema);