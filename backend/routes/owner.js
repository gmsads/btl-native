// routes/owner.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Service = require('../models/Service');
const mongoose = require('mongoose');

/**
 * Owner Authentication Middleware
 * Verifies JWT token and ensures user has 'owner' role
 */
const ownerAuth = async (req, res, next) => {
  try {
    // Extract token from Authorization header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    // Check if token exists
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No authentication token provided' 
      });
    }

    // Import jwt module (moved to top-level in actual implementation)
    const jwt = require('jsonwebtoken');
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user by ID from token, exclude password field
    const user = await User.findById(decoded.userId).select('-password');
    
    // Check if user exists
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid authentication token' 
      });
    }

    // Check if user has owner role
    if (user.role !== 'owner') {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Owner privileges required.' 
      });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Owner authentication middleware error:', error);
    
    // Handle specific JWT errors
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token format' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token has expired' 
      });
    }
    
    res.status(401).json({ 
      success: false, 
      message: 'Authentication failed' 
    });
  }
};

// Apply owner authentication to all routes in this file
router.use(ownerAuth);

/**
 * @route   GET /api/owner/stats
 * @desc    Get owner dashboard statistics
 * @access  Private (Owner only)
 * @returns {Object} Dashboard statistics for the owner
 */
router.get('/stats', async (req, res) => {
  try {
    // Get total users (workers + clients) created by this owner
    const totalUsers = await User.countDocuments({ 
      createdBy: req.user._id,
      role: { $in: ['user', 'client'] } 
    });
    
    // Get total workers created by this owner
    const totalWorkers = await User.countDocuments({ 
      createdBy: req.user._id,
      role: 'user' 
    });
    
    // Get total clients created by this owner
    const totalClients = await User.countDocuments({ 
      createdBy: req.user._id,
      role: 'client' 
    });
    
    // Get total services created by this owner
    const totalServices = await Service.countDocuments({ 
      createdBy: req.user._id 
    });
    
    // Aggregate services by status for this owner
    const servicesByStatus = await Service.aggregate([
      {
        $match: { createdBy: req.user._id }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Count assigned services
    const assignedServices = await Service.countDocuments({ 
      createdBy: req.user._id,
      assignedTo: { $ne: null } 
    });
    
    // Count unassigned services
    const unassignedServices = await Service.countDocuments({ 
      createdBy: req.user._id,
      assignedTo: null 
    });

    // Calculate completion rate (completed services / total services)
    const completedServices = servicesByStatus.find(s => s._id === 'completed')?.count || 0;
    const completionRate = totalServices > 0 
      ? Math.round((completedServices / totalServices) * 100) 
      : 0;

    // Return all statistics
    res.json({
      success: true,
      stats: {
        totalUsers,
        totalWorkers,
        totalClients,
        totalServices,
        servicesByStatus,
        assignedServices,
        unassignedServices,
        completionRate
      }
    });
  } catch (error) {
    console.error('Error fetching owner dashboard statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics. Please try again.'
    });
  }
});

/**
 * @route   GET /api/owner/users
 * @desc    Get all users created by this owner
 * @access  Private (Owner only)
 * @returns {Array} List of users created by the owner
 */
router.get('/users', async (req, res) => {
  try {
    // Query users created by this owner, exclude password, sort by creation date
    const users = await User.find({ 
      createdBy: req.user._id,
      role: { $in: ['user', 'client'] } 
    })
    .select('-password')
    .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Error fetching owner users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users. Please try again.'
    });
  }
});

/**
 * @route   GET /api/owner/services
 * @desc    Get all services created by this owner
 * @access  Private (Owner only)
 * @query   {string} status - Filter services by status
 * @returns {Array} List of services created by the owner
 */
router.get('/services', async (req, res) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    
    // Build filter for services created by this owner
    let filter = { createdBy: req.user._id };
    
    // Add status filter if provided and not 'all'
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    // Add search functionality if search query provided
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get total count for pagination
    const totalServices = await Service.countDocuments(filter);
    
    // Fetch services with pagination and population
    const services = await Service.find(filter)
      .populate('createdBy', 'username email role contactNumber')
      .populate('assignedTo', 'username email contactNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalServices / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.json({
      success: true,
      count: services.length,
      total: totalServices,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNextPage,
        hasPrevPage,
        limit: limitNum
      },
      services
    });
  } catch (error) {
    console.error('Error fetching owner services:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services. Please try again.'
    });
  }
});

/**
 * @route   GET /api/owner/available-workers
 * @desc    Get available workers created by this owner
 * @access  Private (Owner only)
 * @returns {Array} List of available workers
 */
router.get('/available-workers', async (req, res) => {
  try {
    // Find active workers created by this owner
    const workers = await User.find({ 
      createdBy: req.user._id,
      role: 'user',
      isActive: true 
    }).select('username email contactNumber createdAt');

    res.json({
      success: true,
      count: workers.length,
      workers
    });

  } catch (error) {
    console.error('Error fetching available workers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch workers. Please try again.'
    });
  }
});

/**
 * @route   POST /api/owner/users
 * @desc    Create a new user (worker or client)
 * @access  Private (Owner only)
 * @body    {string} username - User's username
 * @body    {string} email - User's email
 * @body    {string} password - User's password (min 6 chars)
 * @body    {string} contactNumber - User's contact number
 * @body    {string} role - User's role ('user' or 'client')
 * @body    {string} businessName - Business name (required for clients)
 * @returns {Object} Created user data
 */
router.post('/users', async (req, res) => {
  try {
    const { username, email, password, contactNumber, role = 'user', businessName } = req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username, email, and password are required' 
      });
    }

    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide a valid email address' 
      });
    }

    // Validate business name for clients
    if (role === 'client' && !businessName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Business name is required for client accounts' 
      });
    }

    // Prevent owners from creating admin or owner accounts
    if (role === 'admin' || role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to create admin or owner accounts'
      });
    }

    // Check for existing user with same email or username
    const existingUser = await User.findOne({ 
      $or: [{ email: email.toLowerCase() }, { username }] 
    });

    if (existingUser) {
      const conflictField = existingUser.email === email.toLowerCase() ? 'email' : 'username';
      return res.status(409).json({
        success: false,
        message: `A user with this ${conflictField} already exists`
      });
    }

    // Prepare user data object
    const userData = { 
      username, 
      email: email.toLowerCase(), // Store email in lowercase
      password, 
      role,
      createdBy: req.user._id, // Track creator
      contactNumber: contactNumber || ''
    };

    // Add business name for clients
    if (role === 'client' && businessName) {
      userData.businessName = businessName;
    }

    // Create and save new user
    const user = new User(userData);
    await user.save();

    // Generate user response without sensitive data
    const userResponse = {
      id: user._id,
      username: user.username,
      email: user.email,
      contactNumber: user.contactNumber,
      role: user.role,
      businessName: user.businessName || '',
      createdAt: user.createdAt,
      isActive: user.isActive
    };

    res.status(201).json({
      success: true,
      message: `User created successfully as ${role === 'user' ? 'worker' : 'client'}`,
      user: userResponse
    });

  } catch (error) {
    console.error('Error creating user:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists'
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create user. Please try again.'
    });
  }
});

/**
 * @route   PUT /api/owner/users/:id
 * @desc    Update a user created by this owner
 * @access  Private (Owner only)
 * @param   {string} id - User ID
 * @body    {string} username - Updated username
 * @body    {string} email - Updated email
 * @body    {string} contactNumber - Updated contact number
 * @body    {string} role - Updated role
 * @body    {string} businessName - Updated business name (for clients)
 * @returns {Object} Updated user data
 */
router.put('/users/:id', async (req, res) => {
  try {
    const { username, email, contactNumber, role, businessName, isActive } = req.body;

    // Validate required fields
    if (!username || !email || !role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username, email, and role are required' 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide a valid email address' 
      });
    }

    // Prevent owners from updating users to admin/owner roles
    if (role === 'admin' || role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'You cannot change users to admin or owner roles'
      });
    }

    // Validate user ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format'
      });
    }

    // Check if user exists and was created by this owner
    const existingUser = await User.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found or you do not have permission to edit this user'
      });
    }

    // Check for duplicate email or username (excluding current user)
    const duplicateUser = await User.findOne({
      $and: [
        { _id: { $ne: req.params.id } },
        { $or: [{ email: email.toLowerCase() }, { username }] }
      ]
    });

    if (duplicateUser) {
      const conflictField = duplicateUser.email === email.toLowerCase() ? 'email' : 'username';
      return res.status(409).json({
        success: false,
        message: `A user with this ${conflictField} already exists`
      });
    }

    // Prepare update data
    const updateData = { 
      username, 
      email: email.toLowerCase(),
      role,
      contactNumber: contactNumber || '',
      isActive: isActive !== undefined ? isActive : existingUser.isActive
    };
    
    // Handle business name based on role
    if (role === 'client') {
      if (!businessName) {
        return res.status(400).json({ 
          success: false, 
          message: 'Business name is required for client accounts' 
        });
      }
      updateData.businessName = businessName;
    } else {
      updateData.businessName = undefined; // Remove business name for non-clients
    }

    // Update user in database
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { 
        new: true, 
        runValidators: true 
      }
    ).select('-password');

    res.json({
      success: true,
      message: 'User updated successfully',
      user: updatedUser
    });

  } catch (error) {
    console.error('Error updating user:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists'
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to update user. Please try again.'
    });
  }
});

/**
 * @route   DELETE /api/owner/users/:id
 * @desc    Delete a user created by this owner
 * @access  Private (Owner only)
 * @param   {string} id - User ID
 * @returns {Object} Success message
 */
router.delete('/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    
    // Validate user ID format
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format'
      });
    }
    
    // Check if user exists and was created by this owner
    const userToDelete = await User.findOne({
      _id: userId,
      createdBy: req.user._id
    });
    
    if (!userToDelete) {
      return res.status(404).json({
        success: false,
        message: 'User not found or you do not have permission to delete this user'
      });
    }

    // Check if user has any assigned services
    const assignedServicesCount = await Service.countDocuments({
      assignedTo: userId,
      status: { $in: ['pending', 'in_progress'] }
    });

    if (assignedServicesCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete user with assigned active services. Please reassign services first.'
      });
    }

    // Delete the user
    await User.findByIdAndDelete(userId);
    
    // Delete all services created by this user
    await Service.deleteMany({ createdBy: userId });

    res.json({
      success: true,
      message: 'User and their associated services have been deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user. Please try again.'
    });
  }
});

/**
 * @route   DELETE /api/owner/services/:id
 * @desc    Delete a service created by this owner
 * @access  Private (Owner only)
 * @param   {string} id - Service ID
 * @returns {Object} Success message
 */
router.delete('/services/:id', async (req, res) => {
  try {
    // Validate service ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID format'
      });
    }
    
    // Check if service exists and was created by this owner
    const service = await Service.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission to delete this service'
      });
    }

    // Check if service is assigned and active
    if (service.assignedTo && service.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an assigned active service. Please unassign or complete it first.'
      });
    }

    // Delete images from Cloudinary if they exist
    if (service.images && service.images.length > 0) {
      try {
        const cloudinary = require('../utils/cloudinary');
        
        // Delete all images associated with the service
        const deletePromises = service.images.map(async (image) => {
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (cloudinaryError) {
              console.warn(`Failed to delete image ${image.public_id} from Cloudinary:`, cloudinaryError);
            }
          }
        });
        
        await Promise.all(deletePromises);
      } catch (cloudinaryError) {
        console.error('Cloudinary image deletion error:', cloudinaryError);
        // Continue with service deletion even if image deletion fails
      }
    }

    // Delete the service from database
    await Service.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Service deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete service. Please try again.'
    });
  }
});

/**
 * @route   PATCH /api/owner/services/:id/assign
 * @desc    Assign or unassign a service to a worker
 * @access  Private (Owner only)
 * @param   {string} id - Service ID
 * @body    {string} assignedTo - Worker ID to assign (or null to unassign)
 * @returns {Object} Updated service data
 */
router.patch('/services/:id/assign', async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const serviceId = req.params.id;

    // Validate service ID format
    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service ID format'
      });
    }

    // Check if service exists and was created by this owner
    const service = await Service.findOne({
      _id: serviceId,
      createdBy: req.user._id
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found or you do not have permission to modify this service'
      });
    }

    // If assigning to a worker, validate the worker
    if (assignedTo && assignedTo !== 'null' && assignedTo !== 'undefined') {
      // Validate worker ID format
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid worker ID format'
        });
      }

      // Check if worker exists and was created by this owner
      const assignedUser = await User.findOne({
        _id: assignedTo,
        createdBy: req.user._id,
        role: 'user'
      });
      
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          message: 'Worker not found or you do not have permission to assign to this worker'
        });
      }
      
      // Check if worker is active
      if (!assignedUser.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Cannot assign service to an inactive worker'
        });
      }
    }

    // Prepare update data
    const updateData = { 
      assignedTo: assignedTo && assignedTo !== 'null' && assignedTo !== 'undefined' 
        ? assignedTo 
        : null 
    };
    
    // Update status based on assignment
    if (updateData.assignedTo) {
      updateData.status = 'in_progress';
    } else if (service.status === 'in_progress') {
      updateData.status = 'pending';
    }

    // Update service in database
    const updatedService = await Service.findByIdAndUpdate(
      serviceId,
      updateData,
      { 
        new: true, 
        runValidators: true,
        populate: [
          { 
            path: 'assignedTo', 
            select: 'username email contactNumber isActive createdAt' 
          },
          { 
            path: 'createdBy', 
            select: 'username email contactNumber' 
          }
        ]
      }
    );

    res.json({
      success: true,
      message: updateData.assignedTo 
        ? 'Service assigned to worker successfully' 
        : 'Service unassigned successfully',
      service: updatedService
    });

  } catch (error) {
    console.error('Error assigning service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign service. Please try again.'
    });
  }
});

/**
 * @route   GET /api/owner/profile
 * @desc    Get owner profile information
 * @access  Private (Owner only)
 * @returns {Object} Owner profile data
 */
router.get('/profile', async (req, res) => {
  try {
    // Get owner profile without sensitive data
    const ownerProfile = await User.findById(req.user._id)
      .select('-password')
      .lean();
    
    // Get additional owner statistics
    const recentServices = await Service.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('assignedTo', 'username')
      .select('title status assignedTo createdAt');
    
    const recentUsers = await User.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('username email role createdAt');
    
    res.json({
      success: true,
      profile: {
        ...ownerProfile,
        recentServices,
        recentUsers
      }
    });
  } catch (error) {
    console.error('Error fetching owner profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile. Please try again.'
    });
  }
});

/**
 * @route   PUT /api/owner/profile
 * @desc    Update owner profile
 * @access  Private (Owner only)
 * @body    {string} username - Updated username
 * @body    {string} email - Updated email
 * @body    {string} contactNumber - Updated contact number
 * @returns {Object} Updated profile data
 */
router.put('/profile', async (req, res) => {
  try {
    const { username, email, contactNumber } = req.body;
    
    // Validate required fields
    if (!username || !email) {
      return res.status(400).json({
        success: false,
        message: 'Username and email are required'
      });
    }
    
    // Check for duplicate email (excluding current owner)
    const duplicateUser = await User.findOne({
      $and: [
        { _id: { $ne: req.user._id } },
        { $or: [{ email: email.toLowerCase() }, { username }] }
      ]
    });
    
    if (duplicateUser) {
      return res.status(409).json({
        success: false,
        message: 'Username or email already exists'
      });
    }
    
    // Update owner profile
    const updatedProfile = await User.findByIdAndUpdate(
      req.user._id,
      {
        username,
        email: email.toLowerCase(),
        contactNumber: contactNumber || ''
      },
      { new: true, runValidators: true }
    ).select('-password');
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: updatedProfile
    });
  } catch (error) {
    console.error('Error updating owner profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile. Please try again.'
    });
  }
});

// Export the router
module.exports = router;