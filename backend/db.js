// db.js - Fixed with URL-encoded password
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // URL-encode the password: Test@1234! becomes Test%401234!
    const connectionString = 'mongodb+srv://savithria774_db_user1:Test%401234!@cluster0.r0aoakr.mongodb.net/btlmanager?retryWrites=true&w=majority&appName=Cluster0';
    
    console.log('🔧 Attempting to connect to MongoDB...');
    
    await mongoose.connect(connectionString, {
      serverSelectionTimeoutMS: 10000, // Increase timeout to 10s
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 5
    });
    
    console.log('✅ MongoDB connected successfully');
    
    // Connection event listeners
    mongoose.connection.on('connected', () => {
      console.log('✅ Mongoose connected to MongoDB');
    });
    
    mongoose.connection.on('error', (err) => {
      console.error('❌ Mongoose connection error:', err.message);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ Mongoose disconnected from MongoDB');
    });
    
    // Handle app termination
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed due to app termination');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.log('\n🔍 Troubleshooting steps:');
    console.log('1. Check if password is correct: Test@1234!');
    console.log('2. Ensure IP is whitelisted in MongoDB Atlas');
    console.log('3. Check network connection');
    console.log('4. Verify database name exists (btlmanager)');
    console.log('\n💡 Connection string used:');
    console.log('mongodb+srv://savithria774_db_user1:Test%401234!@cluster0.r0aoakr.mongodb.net/btlmanager?retryWrites=true&w=majority&appName=Cluster0');
    process.exit(1);
  }
};

module.exports = connectDB;