const express = require('express');
const User = require('../models/User');
const Service = require('../models/Service');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Admin auth middleware
const adminAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token' 
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Admin access required' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Admin auth middleware error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Token invalid' 
    });
  }
};

// =====================================================
// USER MANAGEMENT ROUTES
// =====================================================

// ✅ Route 1: Get available workers (users with role 'user')
router.get('/workers/available', adminAuth, async (req, res) => {
  try {
    console.log('📋 Fetching available workers...');
    
    const workers = await User.find({ 
      role: 'user',
      isActive: true 
    }).select('username email contactNumber');

    console.log(`✅ Found ${workers.length} available workers`);

    res.json({
      success: true,
      workers
    });

  } catch (error) {
    console.error('❌ Get workers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching workers: ' + error.message
    });
  }
});

// ✅ Route 2: Get all users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    
    res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error('❌ Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

// ✅ Route 3: Get specific user details
router.get('/users/:id', adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('❌ Get user details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user details'
    });
  }
});

// ✅ Route 4: Create new user
router.post('/users', adminAuth, async (req, res) => {
  try {
    const { username, email, password, contactNumber, role = 'user', businessName, ownerLevel } = req.body;

    // Validation
    if (!username || !email || !password) {
      const missingFields = [];
      if (!username) missingFields.push('username');
      if (!email) missingFields.push('email');
      if (!password) missingFields.push('password');
      
      return res.status(400).json({ 
        success: false, 
        message: `Missing required fields: ${missingFields.join(', ')}` 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters' 
      });
    }

    // Validate business name for clients
    if (role === 'client' && !businessName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Business name is required for client registration' 
      });
    }

    // Validate owner level for owners
    if (role === 'owner' && !ownerLevel) {
      return res.status(400).json({ 
        success: false, 
        message: 'Owner level is required for owner registration' 
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or username'
      });
    }

    // Create user data object
    const userData = { 
      username, 
      email, 
      password, 
      role
    };

    // Add optional fields if provided
    if (contactNumber) {
      userData.contactNumber = contactNumber;
    }

    if (role === 'client') {
      userData.businessName = businessName;
    }

    if (role === 'owner') {
      userData.ownerLevel = ownerLevel;
      userData.subscriptionStatus = 'active';
      // Add 30 days trial
      userData.subscriptionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }

    // Create user
    const user = new User(userData);
    await user.save();

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        contactNumber: user.contactNumber || '',
        role: user.role,
        businessName: user.businessName,
        ownerLevel: user.ownerLevel,
        subscriptionStatus: user.subscriptionStatus,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('❌ Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating user: ' + error.message
    });
  }
});

// ✅ Route 5: Update user
router.put('/users/:id', adminAuth, async (req, res) => {
  try {
    const { username, email, contactNumber, role, businessName, ownerLevel } = req.body;

    // Validation
    if (!username || !email || !role) {
      const missingFields = [];
      if (!username) missingFields.push('username');
      if (!email) missingFields.push('email');
      if (!role) missingFields.push('role');
      
      return res.status(400).json({ 
        success: false, 
        message: `Missing required fields: ${missingFields.join(', ')}` 
      });
    }

    // Check if email or username already exists (excluding current user)
    const existingUser = await User.findOne({
      $and: [
        { _id: { $ne: req.params.id } },
        { $or: [{ email }, { username }] }
      ]
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists'
      });
    }

    // Prepare update data
    const updateData = { 
      username, 
      email, 
      role,
      contactNumber: contactNumber || '' 
    };
    
    // Only include businessName if role is client
    if (role === 'client') {
      if (!businessName) {
        return res.status(400).json({ 
          success: false, 
          message: 'Business name is required for client role' 
        });
      }
      updateData.businessName = businessName;
    } else {
      updateData.businessName = undefined;
    }

    // Handle owner-specific fields
    if (role === 'owner') {
      if (!ownerLevel) {
        return res.status(400).json({ 
          success: false, 
          message: 'Owner level is required for owner role' 
        });
      }
      updateData.ownerLevel = ownerLevel;
      updateData.subscriptionStatus = 'active';
    } else {
      updateData.ownerLevel = undefined;
      updateData.subscriptionStatus = undefined;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      user: updatedUser
    });

  } catch (error) {
    console.error('❌ Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user: ' + error.message
    });
  }
});

// ✅ Route 6: Delete user
router.delete('/users/:id', adminAuth, async (req, res) => {
  try {
    const userId = req.params.id;
    
    // Prevent admin from deleting themselves
    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    const user = await User.findByIdAndDelete(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Also delete all services created by this user
    await Service.deleteMany({ createdBy: userId });

    res.json({
      success: true,
      message: 'User and their services deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user'
    });
  }
});

// =====================================================
// SERVICE MANAGEMENT ROUTES
// =====================================================

// ✅ Route 7: Get all services with optional filters
router.get('/services', adminAuth, async (req, res) => {
  try {
    const { status, userId } = req.query;
    
    let filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (userId && userId !== 'all') {
      filter.createdBy = userId;
    }

    const services = await Service.find(filter)
      .populate('createdBy', 'username email role contactNumber')
      .populate('assignedTo', 'username email contactNumber')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      services
    });
  } catch (error) {
    console.error('❌ Get services error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services'
    });
  }
});

// ✅ Route 8: Get specific service details
router.get('/services/:id', adminAuth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('createdBy', 'username email role contactNumber')
      .populate('assignedTo', 'username email contactNumber');

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.json({
      success: true,
      service
    });
  } catch (error) {
    console.error('❌ Get service details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service details'
    });
  }
});

// ✅ Route 9: Update service status
router.patch('/services/:id/status', adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    
    const validStatuses = ['pending', 'active', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const updatedService = await Service.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('createdBy', 'username email')
     .populate('assignedTo', 'username email');

    if (!updatedService) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.json({
      success: true,
      message: `Service status updated to ${status}`,
      service: updatedService
    });
  } catch (error) {
    console.error('❌ Update service status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service status'
    });
  }
});

// ✅ Route 10: Delete service
router.delete('/services/:id', adminAuth, async (req, res) => {
  try {
    console.log('=== ADMIN DELETE SERVICE REQUEST ===');
    console.log('Service ID:', req.params.id);
    console.log('Admin user:', {
      id: req.user._id,
      username: req.user.username,
      role: req.user.role
    });

    const service = await Service.findById(req.params.id);
    
    if (!service) {
      console.log('❌ Service not found');
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    console.log('Service to delete:', {
      businessName: service.businessName,
      serviceType: service.serviceType,
      createdBy: service.createdBy,
      imagesCount: service.images?.length || 0
    });

    // Delete images from Cloudinary first
    if (service.images && service.images.length > 0) {
      console.log(`Deleting ${service.images.length} images from Cloudinary...`);
      
      // Import cloudinary
      const cloudinary = require('../utils/cloudinary');
      
      for (const image of service.images) {
        if (image.public_id) {
          try {
            await cloudinary.uploader.destroy(image.public_id);
            console.log(`✅ Deleted image: ${image.public_id}`);
          } catch (cloudinaryError) {
            console.error(`❌ Failed to delete image from Cloudinary: ${image.public_id}`, cloudinaryError);
            // Continue with deletion even if Cloudinary fails
          }
        }
      }
    }

    // Delete the service from database
    await Service.findByIdAndDelete(req.params.id);
    
    console.log('✅ Service deleted successfully from database');

    res.json({
      success: true,
      message: 'Service deleted successfully'
    });

  } catch (error) {
    console.error('❌ Admin delete service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting service: ' + error.message
    });
  }
});

// =====================================================
// SERVICE ASSIGNMENT ROUTES
// =====================================================

// ✅ Route 11: Assign service to worker (ADMIN VERSION)
router.patch('/services/:id/assign', adminAuth, async (req, res) => {
  try {
    const { assignedTo } = req.body; // Frontend sends 'assignedTo'
    
    console.log('=== ADMIN ASSIGN SERVICE REQUEST ===');
    console.log('📍 URL:', req.originalUrl);
    console.log('📦 Service ID:', req.params.id);
    console.log('👤 Assigned To (worker ID):', assignedTo);
    console.log('🔐 Admin user:', {
      id: req.user._id,
      username: req.user.username,
      role: req.user.role
    });
    console.log('📨 Request body:', req.body);

    // Validate worker ID
    if (!assignedTo) {
      console.log('❌ Worker ID is missing from request');
      return res.status(400).json({
        success: false,
        message: 'Worker ID is required'
      });
    }

    // Check if worker exists and has correct role
    const worker = await User.findById(assignedTo);
    if (!worker) {
      console.log('❌ Worker not found with ID:', assignedTo);
      return res.status(404).json({
        success: false,
        message: 'Worker not found'
      });
    }

    if (worker.role !== 'user') {
      console.log('❌ User is not a worker. Role:', worker.role);
      return res.status(400).json({
        success: false,
        message: 'Selected user is not a worker'
      });
    }

    // Check if service exists
    const service = await Service.findById(req.params.id);
    if (!service) {
      console.log('❌ Service not found with ID:', req.params.id);
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    console.log('✅ Service found:', {
      businessName: service.businessName,
      currentStatus: service.status,
      currentAssignedTo: service.assignedTo
    });

    // Assign the service
    service.assignedTo = assignedTo;
    service.status = 'active';
    await service.save();

    console.log('✅ Service assigned successfully');

    // Get populated service for response
    const populatedService = await Service.findById(req.params.id)
      .populate('createdBy', 'username email contactNumber')
      .populate('assignedTo', 'username email contactNumber');

    res.json({
      success: true,
      message: 'Service assigned successfully',
      service: populatedService
    });

  } catch (error) {
    console.error('❌ Admin assign service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning service: ' + error.message
    });
  }
});

// ✅ Route 12: Unassign service from worker (ADMIN VERSION)
router.patch('/services/:id/unassign', adminAuth, async (req, res) => {
  try {
    console.log('=== ADMIN UNASSIGN SERVICE REQUEST ===');
    console.log('📍 URL:', req.originalUrl);
    console.log('📦 Service ID:', req.params.id);
    console.log('🔐 Admin user:', {
      id: req.user._id,
      username: req.user.username,
      role: req.user.role
    });

    const service = await Service.findById(req.params.id);
    if (!service) {
      console.log('❌ Service not found');
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    console.log('✅ Service found:', {
      businessName: service.businessName,
      assignedTo: service.assignedTo
    });

    service.assignedTo = null;
    service.status = 'pending';
    await service.save();

    console.log('✅ Service unassigned successfully');

    const populatedService = await Service.findById(req.params.id)
      .populate('createdBy', 'username email contactNumber');

    res.json({
      success: true,
      message: 'Service unassigned successfully',
      service: populatedService
    });

  } catch (error) {
    console.error('❌ Admin unassign service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error unassigning service: ' + error.message
    });
  }
});

// =====================================================
// DASHBOARD STATISTICS
// =====================================================

// ✅ Route 13: Get dashboard statistics
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ role: 'admin' });
    const totalWorkers = await User.countDocuments({ role: 'user' });
    const totalServices = await Service.countDocuments();
    
    const servicesByStatus = await Service.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const servicesByUser = await Service.aggregate([
      {
        $group: {
          _id: '$createdBy',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          username: '$user.username',
          email: '$user.email',
          contactNumber: '$user.contactNumber',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ]);

    const assignedServices = await Service.countDocuments({ assignedTo: { $ne: null } });
    const unassignedServices = await Service.countDocuments({ assignedTo: null });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalAdmins,
        totalWorkers,
        totalServices,
        servicesByStatus,
        servicesByUser,
        assignedServices,
        unassignedServices
      }
    });
  } catch (error) {
    console.error('❌ Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics'
    });
  }
});

// =====================================================
// TEST ROUTE (FOR DEBUGGING)
// =====================================================

// ✅ Route 14: Test route to verify admin routes are working
router.get('/test', adminAuth, (req, res) => {
  res.json({
    success: true,
    message: 'Admin routes are working!',
    user: {
      id: req.user._id,
      username: req.user.username,
      role: req.user.role
    }
  });
});

module.exports = router;