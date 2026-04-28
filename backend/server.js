// backend/server.js
// COMPLETE & UPDATED VERSION (REAL MOBILE SAFE)

// Load Express framework
const express = require('express');

// Load Mongoose for MongoDB
const mongoose = require('mongoose');

// Enable CORS
const cors = require('cors');

// Load environment variables from .env file
require('dotenv').config();

// Create Express app
const app = express();

/* =====================================================
   MIDDLEWARE
===================================================== */

// Enable CORS for all origins (safe for dev)
app.use(cors());

// Parse incoming JSON requests
app.use(express.json());

/* =====================================================
   MONGODB CONNECTION
===================================================== */

const MONGO_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mern-login';

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
  });

/* =====================================================
   REQUEST LOGGER (DEBUGGING)
===================================================== */

// Logs every incoming request (helps debug mobile issues)
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.url}`);
  console.log('📱 Headers:', req.headers);
  next();
});

/* =====================================================
   TEST ENDPOINTS (ADD THESE FOR DEBUGGING)
===================================================== */

// Simple test endpoint to check if server is reachable
app.get('/api/test', (req, res) => {
  console.log('✅ Test endpoint hit!');
  res.json({ 
    success: true, 
    message: 'Server is reachable!',
    time: new Date().toISOString(),
    ip: req.ip
  });
});

// Test auth endpoint
app.post('/api/auth/test', (req, res) => {
  console.log('✅ Auth test endpoint hit!');
  res.json({ 
    success: true, 
    message: 'Auth endpoint is working!',
    body: req.body 
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MERN Login API is running!',
    endpoints: [
      '/api/test',
      '/api/auth/test',
      '/api/auth/login',
      '/api/auth/register',
      '/api/services',
      '/api/admin',
      '/api/owner'
    ]
  });
});

/* =====================================================
   ROUTES
===================================================== */

// Auth routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Service routes
const serviceRoutes = require('./routes/services');
app.use('/api/services', serviceRoutes);

// Worker routes
const workerRoutes = require('./routes/workers');
app.use('/api/workers', workerRoutes);

// Owner routes
const ownerRoutes = require('./routes/owner');
app.use('/api/owner', ownerRoutes);

// Admin routes
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);

/* =====================================================
   404 HANDLER
===================================================== */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

/* =====================================================
   GLOBAL ERROR HANDLER
===================================================== */

app.use((err, req, res, next) => {
  console.error('❌ SERVER ERROR:', err.stack);

  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

/* =====================================================
   START SERVER (VERY IMPORTANT)
===================================================== */

const PORT = 5002;

// 🔹 This is crucial for real mobile devices
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Local: http://localhost:${PORT}`);
  console.log(`📱 Network: http://192.168.0.17:${PORT}`);
  console.log(`📱 Test endpoint: http://192.168.0.17:${PORT}/api/test`);
});