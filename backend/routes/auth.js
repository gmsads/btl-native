// Line 1: Import express framework
const express = require('express');

// Line 2: Import JWT for token generation
const jwt = require('jsonwebtoken');

// Line 3: Import User model
const User = require('../models/User');

// Line 4: Create express router
const router = express.Router();

// Line 5: Define authentication middleware
const auth = async (req, res, next) => {
  try {
    // Line 6: Get Authorization header from request
    const authHeader = req.header('Authorization');

    // Line 7: Check if token exists and has correct format
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // Line 8: Return 401 if no valid token
      return res.status(401).json({
        success: false,
        message: 'No token provided',
      });
    }

    // Line 9: Extract token from header
    const token = authHeader.replace('Bearer ', '');

    // Line 10: Verify JWT token with secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Line 11: Find user by ID from token, exclude password
    const user = await User.findById(decoded.userId).select('-password');

    // Line 12: Check if user exists
    if (!user) {
      // Line 13: Return 401 if user not found
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }

    // Line 14: Attach user to request object
    req.user = user;

    // Line 15: Call next middleware
    next();
  } catch (error) {
    // Line 16: Log authentication error
    console.error('❌ Auth middleware error:', error.message);

    // Line 17: Return 401 for any token error
    res.status(401).json({
      success: false,
      message: 'Token invalid or expired',
    });
  }
};

// Line 18: POST /register route
router.post('/register', async (req, res) => {
  try {
    // Line 19: Destructure data from request body
    const {
      username,
      contactNumber,
      password,
      email,
      role = 'user',
      businessName,
      ownerLevel,
    } = req.body;

    /* ---------- VALIDATION SECTION ---------- */

    // Line 20: Check required fields
    if (!username || !contactNumber || !password) {
      // Line 21: Return 400 if missing required fields
      return res.status(400).json({
        success: false,
        message: 'Username, mobile number and password are required',
      });
    }

    // Line 22: Validate contact number format
    if (!/^[0-9]{10,15}$/.test(contactNumber)) {
      // Line 23: Return 400 for invalid phone format
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid mobile number (10–15 digits)',
      });
    }

    // Line 24: Validate password length
    if (password.length < 6) {
      // Line 25: Return 400 for short password
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    // Line 26: Validate business name for clients
    if (role === 'client' && !businessName) {
      // Line 27: Return 400 if client missing business name
      return res.status(400).json({
        success: false,
        message: 'Business name is required for client',
      });
    }

    // Line 28: Validate owner level for owners
    if (role === 'owner' && !ownerLevel) {
      // Line 29: Return 400 if owner missing level
      return res.status(400).json({
        success: false,
        message: 'Owner level is required for owner',
      });
    }

    /* ---------- DUPLICATE CHECK SECTION ---------- */

    // Line 30: Check for existing username
    const existingUsername = await User.findOne({ 
      username: username.trim() 
    });

    // Line 31: Check for existing contact number
    const existingContact = await User.findOne({ 
      contactNumber: contactNumber.trim() 
    });

    // Line 32: Variable for existing email check
    let existingEmail = null;
    
    // Line 33: Only check email if provided and not empty
    if (email && email.trim() !== '') {
      // Line 34: Check for existing email
      existingEmail = await User.findOne({ 
        email: email.trim().toLowerCase() 
      });
    }

    // Line 35: Return error if username exists
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: 'Username already exists',
      });
    }

    // Line 36: Return error if contact number exists
    if (existingContact) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number already exists',
      });
    }

    // Line 37: Return error if email exists
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    /* ---------- USER CREATION SECTION ---------- */

    // Line 38: Build user data object
    const userData = {
      username: username.trim(),
      contactNumber: contactNumber.trim(),
      password: password,
      role: role,
      isActive: true,
      email: null, // Default to null
    };

    // Line 39: Set email only if provided
    if (email && email.trim() !== '') {
      userData.email = email.trim().toLowerCase();
    }

    // Line 40: Add business name for clients
    if (role === 'client' && businessName) {
      userData.businessName = businessName.trim();
    }

    // Line 41: Add owner level for owners
    if (role === 'owner' && ownerLevel) {
      userData.ownerLevel = ownerLevel;
    }

    /* ---------- DATABASE OPERATION SECTION ---------- */

    // Line 42: Create new User instance
    const user = new User(userData);

    // Line 43: Save user to database
    await user.save();

    /* ---------- TOKEN GENERATION SECTION ---------- */

    // Line 44: Generate JWT token
    const token = jwt.sign(
      // Line 45: Token payload with user ID
      { userId: user._id },
      // Line 46: Secret key from environment
      process.env.JWT_SECRET,
      // Line 47: Token expires in 7 days
      { expiresIn: '7d' }
    );

    /* ---------- RESPONSE SECTION ---------- */

    // Line 48: Return success response
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token: token,
      user: {
        _id: user._id,
        username: user.username,
        contactNumber: user.contactNumber,
        email: user.email || '',
        role: user.role,
        businessName: user.businessName || '',
        ownerLevel: user.ownerLevel || '',
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiry: user.subscriptionExpiry,
        isActive: user.isActive,
      },
    });

  } catch (error) {
    // Line 49: Log registration error
    console.error('❌ Registration error:', error);

    // Line 50: Handle duplicate key error (MongoDB error 11000)
    if (error.code === 11000) {
      // Line 51: Check which field caused duplicate
      if (error.keyPattern && error.keyPattern.username) {
        return res.status(400).json({
          success: false,
          message: 'Username already exists',
        });
      } else if (error.keyPattern && error.keyPattern.contactNumber) {
        // Line 52: Contact number duplicate
        return res.status(400).json({
          success: false,
          message: 'Mobile number already exists',
        });
      } else if (error.keyPattern && error.keyPattern.email) {
        // Line 53: Email duplicate
        return res.status(400).json({
          success: false,
          message: 'Email already exists',
        });
      } else {
        // Line 54: Generic duplicate error
        return res.status(400).json({
          success: false,
          message: 'User already exists',
        });
      }
    }

    // Line 55: Handle validation errors
    if (error.name === 'ValidationError') {
      // Line 56: Extract error messages
      const messages = Object.values(error.errors).map(err => err.message);
      // Line 57: Return validation errors
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    // Line 58: Handle all other errors
    res.status(500).json({
      success: false,
      message: 'Server error during registration',
    });
  }
});

// Line 59: POST /login route
router.post('/login', async (req, res) => {
  try {
    // Line 60: Get credentials from request body
    const { contactNumber, password } = req.body;

    // Line 61: Validate required fields
    if (!contactNumber || !password) {
      // Line 62: Return 400 if missing credentials
      return res.status(400).json({
        success: false,
        message: 'Mobile number and password are required',
      });
    }

    // Line 63: Find user by contact number
    const user = await User.findOne({ contactNumber });

    // Line 64: Check if user exists
    if (!user) {
      // Line 65: Return 400 for invalid credentials
      return res.status(400).json({
        success: false,
        message: 'Invalid mobile number or password',
      });
    }

    // Line 66: Check if account is active
    if (!user.isActive) {
      // Line 67: Return 403 for inactive account
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated',
      });
    }

    // Line 68: Compare provided password with stored hash
    const isMatch = await user.comparePassword(password);
    
    // Line 69: Check if password matches
    if (!isMatch) {
      // Line 70: Return 400 for invalid password
      return res.status(400).json({
        success: false,
        message: 'Invalid mobile number or password',
      });
    }

    // Line 71: Generate JWT token
    const token = jwt.sign(
      // Line 72: Token payload with user ID
      { userId: user._id },
      // Line 73: Secret key from environment
      process.env.JWT_SECRET,
      // Line 74: Token expires in 7 days
      { expiresIn: '7d' }
    );

    // Line 75: Return success response
    res.json({
      success: true,
      message: 'Login successful',
      token: token,
      user: {
        _id: user._id,
        username: user.username,
        contactNumber: user.contactNumber,
        email: user.email || '',
        role: user.role,
        businessName: user.businessName || '',
        ownerLevel: user.ownerLevel || '',
        subscriptionStatus: user.subscriptionStatus,
        subscriptionExpiry: user.subscriptionExpiry,
        isActive: user.isActive,
      },
    });

  } catch (error) {
    // Line 76: Log login error
    console.error('❌ Login error:', error);
    
    // Line 77: Return server error
    res.status(500).json({
      success: false,
      message: 'Server error during login',
    });
  }
});

// Line 78: GET /me route (requires authentication)
router.get('/me', auth, (req, res) => {
  // Line 79: Return user data from auth middleware
  res.json({
    success: true,
    user: req.user,
  });
});

// Line 80: Export router
module.exports = router;