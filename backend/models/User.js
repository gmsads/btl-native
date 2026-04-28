// Line 1: Import mongoose for MongoDB operations
const mongoose = require('mongoose');

// Line 2: Import bcryptjs for password hashing
const bcrypt = require('bcryptjs');

// Line 3: Define user schema with fields and options
const userSchema = new mongoose.Schema(
  {
    // Line 4: Username field definition
    username: {
      // Line 5: Field type is String
      type: String,
      // Line 6: Required field with custom error message
      required: [true, 'Username is required'],
      // Line 7: Trim whitespace from both ends
      trim: true,
      // Line 8: Minimum length validation
      minlength: [3, 'Username must be at least 3 characters'],
      // Line 9: Maximum length validation
      maxlength: [30, 'Username cannot exceed 30 characters'],
    },

    // Line 10: Contact number field definition
    contactNumber: {
      // Line 11: Field type is String
      type: String,
      // Line 12: Required field with custom error message
      required: [true, 'Mobile number is required'],
      // Line 13: Trim whitespace
      trim: true,
      // Line 14: Custom validation function
      validate: {
        // Line 15: Validator function checks phone format
        validator: function (v) {
          return /^[0-9]{10,15}$/.test(v);
        },
        // Line 16: Error message for invalid phone
        message: 'Please enter a valid mobile number (10-15 digits)',
      },
    },

    // Line 17: Email field definition
    email: {
      // Line 18: Field type is String
      type: String,
      // Line 19: Trim whitespace
      trim: true,
      // Line 20: Convert to lowercase
      lowercase: true,
      // Line 21: Default value is null for empty emails
      default: null,
    },

    // Line 22: Password field definition
    password: {
      // Line 23: Field type is String
      type: String,
      // Line 24: Required field with custom error message
      required: [true, 'Password is required'],
      // Line 25: Minimum length validation
      minlength: [6, 'Password must be at least 6 characters'],
    },

    // Line 26: Role field definition
    role: {
      // Line 27: Field type is String
      type: String,
      // Line 28: Allowed values for role
      enum: ['user', 'admin', 'client', 'owner'],
      // Line 29: Default role is 'user'
      default: 'user',
      // Line 30: Required field
      required: true,
    },

    // Line 31: Business name field definition
    businessName: {
      // Line 32: Field type is String
      type: String,
      // Line 33: Trim whitespace
      trim: true,
      // Line 34: Maximum length
      maxlength: 100,
      // Line 35: Default empty string
      default: '',
      // Line 36: Required only for client role
      required: function () {
        return this.role === 'client';
      },
    },

    // Line 37: Active status field definition
    isActive: {
      // Line 38: Field type is Boolean
      type: Boolean,
      // Line 39: Default value is true
      default: true,
    },

    // Line 40: Created by reference field
    createdBy: {
      // Line 41: Reference to User model
      type: mongoose.Schema.Types.ObjectId,
      // Line 42: Reference model name
      ref: 'User',
      // Line 43: Default value is null
      default: null,
    },

    // Line 44: Owner level field definition
    ownerLevel: {
      // Line 45: Field type is String
      type: String,
      // Line 46: Allowed values for owner level
      enum: ['standard', 'premium', 'enterprise', ''],
      // Line 47: Default empty string
      default: '',
      // Line 48: Required only for owner role
      required: function () {
        return this.role === 'owner';
      },
    },

    // Line 49: Subscription status field definition
    subscriptionStatus: {
      // Line 50: Field type is String
      type: String,
      // Line 51: Allowed values for subscription
      enum: ['active', 'inactive', 'expired', 'trial'],
      // Line 52: Default based on role
      default: function () {
        return this.role === 'owner' ? 'trial' : 'inactive';
      },
    },

    // Line 53: Subscription expiry field definition
    subscriptionExpiry: {
      // Line 54: Field type is Date
      type: Date,
      // Line 55: Default based on role
      default: function () {
        // Line 56: For owners, set 30-day trial
        if (this.role === 'owner') {
          const expiry = new Date();
          expiry.setDate(expiry.getDate() + 30);
          return expiry;
        }
        // Line 57: For others, return null
        return null;
      },
    },
  },
  {
    // Line 58: Schema options - enable timestamps
    timestamps: true,
  }
);

// Line 59: Virtual property - check if user is owner
userSchema.virtual('isOwner').get(function () {
  // Line 60: Return true if role is 'owner'
  return this.role === 'owner';
});

// Line 61: Virtual property - format contact number
userSchema.virtual('formattedContactNumber').get(function () {
  // Line 62: Return empty string if no contact number
  if (!this.contactNumber) return '';
  // Line 63: Store contact number in variable
  const num = this.contactNumber;

  // Line 64: Format 10-digit numbers as US numbers
  if (num.length === 10) {
    return `+1 ${num.slice(0, 3)}-${num.slice(3, 6)}-${num.slice(6)}`;
  }

  // Line 65: Add + prefix if missing
  if (!num.startsWith('+')) {
    return `+${num}`;
  }

  // Line 66: Return original number if already formatted
  return num;
});

// Line 67: Method - convert user to JSON safely
userSchema.methods.toJSON = function () {
  // Line 68: Convert mongoose document to plain object
  const obj = this.toObject();
  // Line 69: Remove password from output
  delete obj.password;
  // Line 70: Remove version key from output
  delete obj.__v;
  // Line 71: Return safe object
  return obj;
};

// Line 72: Method - compare password with hash
userSchema.methods.comparePassword = async function (candidatePassword) {
  // Line 73: Use bcrypt to compare passwords
  return bcrypt.compare(candidatePassword, this.password);
};

// Line 74: Middleware - hash password before save
userSchema.pre('save', async function () {
  // Line 75: Only hash if password was modified
  if (!this.isModified('password')) return;

  try {
    // Line 76: Generate salt for hashing
    const salt = await bcrypt.genSalt(12);
    // Line 77: Hash the password with salt
    this.password = await bcrypt.hash(this.password, salt);
  } catch (err) {
    // Line 78: Throw error if hashing fails
    throw err;
  }
});

// Line 79: Middleware - update timestamp on findOneAndUpdate
userSchema.pre('findOneAndUpdate', function () {
  // Line 80: Set updatedAt to current date
  this.set({ updatedAt: new Date() });
});

// Line 81: Export the User model
module.exports = mongoose.model('User', userSchema);