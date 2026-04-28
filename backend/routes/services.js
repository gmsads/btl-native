const express = require('express');
const Service = require('../models/Service');
const upload = require('../middleware/upload');
const cloudinary = require('../utils/cloudinary');
const sharp = require('sharp');

const router = express.Router();

// Import auth middleware correctly - create it inline
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No token provided' 
      });
    }

    const jwt = require('jsonwebtoken');
    const User = require('../models/User');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid token' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Token invalid' 
    });
  }
};

// Create new service
router.post('/', auth, async (req, res) => {
  try {
    console.log('=== SERVICE CREATION ===');
    console.log('User:', {
      id: req.user._id,
      username: req.user.username,
      role: req.user.role
    });
    console.log('Request Body:', JSON.stringify(req.body, null, 2));

    const {
      businessName,
      ownerName,
      description,
      contactNumber,
      services,
      serviceType,
      customServiceType,
      quantity,
      location,
      address,
      startDate,
      endDate,
      clientId
    } = req.body;

    // VALIDATION CHECKS
    if (!businessName) {
      return res.status(400).json({
        success: false,
        message: 'Business name is required'
      });
    }

    if (!description || description.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Service description is required'
      });
    }

    if (!contactNumber) {
      return res.status(400).json({
        success: false,
        message: 'Contact number is required'
      });
    }

    if (!startDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date is required'
      });
    }

    // Process services with locations
    let serviceItems = [];
    let totalQty = 0;
    
    if (services && Array.isArray(services)) {
      if (services.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one service type is required'
        });
      }
      
      for (let i = 0; i < services.length; i++) {
        const service = services[i];
        
        if (!service.serviceType) {
          return res.status(400).json({
            success: false,
            message: `Service type is required for service #${i + 1}`
          });
        }
        
        const validServiceTypes = [
          'mobile-vans', 'look-walkers', 'try-cycle', 'auto-booming',
          'auto-stickers', 'auto-tops', 'rounds', 'digital-wall-poster',
          'pole-boards', 'no-parking-boards', 'other'
        ];
        
        if (!validServiceTypes.includes(service.serviceType)) {
          return res.status(400).json({
            success: false,
            message: `Invalid service type "${service.serviceType}" for service #${i + 1}`
          });
        }
        
        if (!service.quantity || service.quantity < 1) {
          return res.status(400).json({
            success: false,
            message: `Valid quantity is required (minimum 1) for service #${i + 1}`
          });
        }
        
        if (service.serviceType === 'other' && (!service.customServiceType || service.customServiceType.trim().length === 0)) {
          return res.status(400).json({
            success: false,
            message: `Custom service type is required when service type is "other" for service #${i + 1}`
          });
        }
        
        if (!service.location || !service.location.address || service.location.address.trim().length === 0) {
          return res.status(400).json({
            success: false,
            message: `Location address is required for service #${i + 1}`
          });
        }
        
        serviceItems.push({
          serviceType: service.serviceType,
          quantity: parseInt(service.quantity),
          customServiceType: service.serviceType === 'other' ? service.customServiceType.trim() : undefined,
          location: {
            type: service.location.type || 'manual',
            address: service.location.address.trim(),
            coordinates: service.location.coordinates || { lat: null, lng: null }
          },
          notes: service.notes || '',
          status: 'pending'
        });
        
        totalQty += parseInt(service.quantity);
      }
    } 
    else if (serviceType) {
      const validServiceTypes = [
        'mobile-vans', 'look-walkers', 'try-cycle', 'auto-booming',
        'auto-stickers', 'auto-tops', 'rounds', 'digital-wall-poster',
        'pole-boards', 'no-parking-boards', 'other'
      ];
      
      if (!validServiceTypes.includes(serviceType)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid service type'
        });
      }
      
      if (!quantity || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: 'Valid quantity is required (minimum 1)'
        });
      }
      
      if (serviceType === 'other' && (!customServiceType || customServiceType.trim().length === 0)) {
        return res.status(400).json({
          success: false,
          message: 'Custom service type is required when service type is "other"'
        });
      }
      
      const serviceLocation = location?.address ? location : 
                            address ? { type: 'manual', address: address } : 
                            { type: 'manual', address: 'Address not provided' };
      
      serviceItems.push({
        serviceType: serviceType,
        quantity: parseInt(quantity),
        customServiceType: serviceType === 'other' ? customServiceType.trim() : undefined,
        location: serviceLocation,
        status: 'pending'
      });
      
      totalQty = parseInt(quantity);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Service information is required'
      });
    }

    const requiresEndDate = ['mobile-vans', 'look-walkers', 'try-cycle', 'auto-booming'];
    const hasServicesRequiringEndDate = serviceItems.some(service => 
      requiresEndDate.includes(service.serviceType)
    );
    
    if (hasServicesRequiringEndDate && !endDate) {
      return res.status(400).json({
        success: false,
        message: 'End date is required for selected service types'
      });
    }

    const start = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start < today) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be in the past'
      });
    }

    if (endDate) {
      const end = new Date(endDate);
      if (end <= start) {
        return res.status(400).json({
          success: false,
          message: 'End date must be after start date'
        });
      }
    }

    const serviceData = {
      businessName: businessName.trim(),
      ownerName: ownerName ? ownerName.trim() : '',
      description: description.trim(),
      contactNumber: contactNumber.trim(),
      services: serviceItems,
      totalQuantity: totalQty,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      createdBy: req.user._id,
      status: 'pending',
      primaryLocation: serviceItems[0]?.location || {
        type: 'manual',
        address: 'Address not provided',
        coordinates: { lat: null, lng: null }
      }
    };

    if (clientId) {
      serviceData.clientId = clientId;
    }

    const service = new Service(serviceData);
    await service.save();
    await service.populate('createdBy', 'username email businessName');

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      service: {
        ...service.toObject(),
        services: serviceItems
      }
    });

  } catch (error) {
    console.error('❌ Create service error:', error);
    console.error('Error stack:', error.stack);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error: ' + errors.join(', ')
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Service already exists with these details'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error creating service: ' + error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get all services for logged-in user
router.get('/my-services', auth, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'client') {
      if (!req.user.businessName) {
        return res.json({
          success: true,
          services: []
        });
      }
      query = { businessName: req.user.businessName };
    } else {
      query = { createdBy: req.user._id };
    }
    
    const services = await Service.find(query)
      .populate('createdBy', 'username email')
      .populate('assignedTo', 'username email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      services
    });

  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching services: ' + error.message
    });
  }
});

// Get services assigned to current worker
router.get('/assigned-to-me', auth, async (req, res) => {
  try {
    if (req.user.role !== 'user') {
      return res.status(403).json({
        success: false,
        message: 'Only workers can access assigned services'
      });
    }

    const services = await Service.find({ 
      assignedTo: req.user._id 
    })
    .populate('createdBy', 'username email')
    .populate('assignedTo', 'username email')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      services: services || []
    });

  } catch (error) {
    console.error('❌ Get assigned services error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching assigned services: ' + error.message
    });
  }
});

// Get single service
router.get('/:id', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('createdBy', 'username email')
      .populate('assignedTo', 'username email');

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      (service.createdBy && service.createdBy._id.toString() === req.user._id.toString()) || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo._id.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this service'
      });
    }

    res.json({
      success: true,
      service
    });

  } catch (error) {
    console.error('❌ Get service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching service: ' + error.message
    });
  }
});

// Update service status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['pending', 'active', 'completed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const service = await Service.findById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this service status'
      });
    }

    if (req.user.role === 'user' && service.assignedTo?.toString() === req.user._id.toString()) {
      if (status === 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Workers cannot set service status back to pending'
        });
      }
    }

    const oldStatus = service.status;
    service.status = status;
    
    if (status === 'active' && oldStatus !== 'active') {
      service.startDate = new Date();
    } else if (status === 'completed' && oldStatus !== 'completed') {
      service.completionDate = new Date();
    }

    await service.save();
    await service.populate('createdBy', 'username email');
    await service.populate('assignedTo', 'username email');

    res.json({
      success: true,
      message: `Service status updated from ${oldStatus} to ${status}`,
      service
    });

  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating service status: ' + error.message
    });
  }
});

// Assign service to worker
router.patch('/:id/assign', auth, async (req, res) => {
  try {
    const { assignedTo } = req.body;

    const service = await Service.findById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can assign services'
      });
    }

    if (assignedTo) {
      const User = require('../models/User');
      const assignedUser = await User.findById(assignedTo);
      if (!assignedUser) {
        return res.status(404).json({
          success: false,
          message: 'Assigned user not found'
        });
      }
      if (assignedUser.role !== 'user') {
        return res.status(400).json({
          success: false,
          message: 'Can only assign services to workers (users with role: user)'
        });
      }
    }

    service.assignedTo = assignedTo || null;
    await service.save();
    await service.populate('assignedTo', 'username email');
    await service.populate('createdBy', 'username email');

    res.json({
      success: true,
      message: assignedTo ? 'Service assigned successfully' : 'Service unassigned successfully',
      service
    });

  } catch (error) {
    console.error('Assign service error:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning service: ' + error.message
    });
  }
});

// Export service as PDF
router.post('/:id/export-pdf', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
      .populate('createdBy', 'username email');

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    if (service.createdBy._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to export this service'
      });
    }

    const pdfContent = `
      SERVICE REPORT
      ==============

      Business Name: ${service.businessName}
      Owner Name: ${service.ownerName || 'Not specified'}
      Service Type: ${service.serviceType}
      Description: ${service.description}
      Status: ${service.status}
      Created: ${new Date(service.createdAt).toLocaleDateString()}
      Start Date: ${new Date(service.startDate).toLocaleDateString()}
      End Date: ${service.endDate ? new Date(service.endDate).toLocaleDateString() : 'Not specified'}
      Location: ${service.location.address || 'Not provided'}
      
      IMAGES (${service.images?.length || 0})
      ======
      ${service.images?.map((img, index) => `
        Image ${index + 1}:
        - Caption: ${img.caption}
        - Source: ${img.source}
        - Date: ${new Date(img.takenAt).toLocaleDateString()}
        - Location: ${img.location?.lat ? `${img.location.lat}, ${img.location.lng}` : 'Not available'}
      `).join('\n') || 'No images available'}

      Report generated on: ${new Date().toLocaleString()}
      Generated by: ${req.user.username}
    `;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${service.businessName}_Service_Report.pdf"`);
    res.send(Buffer.from(pdfContent));

  } catch (error) {
    console.error('PDF export error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating PDF: ' + error.message
    });
  }
});

// ========== FIXED: Image Upload Route with GPS Support ==========
router.post('/:id/images', auth, upload.array('images', 10), async (req, res) => {
  try {
    console.log('=== 🖼️ IMAGE UPLOAD START ===');
    console.log('Service ID:', req.params.id);
    console.log('User:', req.user.username);
    console.log('Files received:', req.files?.length || 0);
    console.log('Form data received:', req.body);
    
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ 
        success: false, 
        message: 'Service not found' 
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to upload images' 
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No images provided' 
      });
    }

    // ========== GPS PARSING - FIXED ==========
    let latitude = null;
    if (req.body.latitude !== undefined && req.body.latitude !== null && req.body.latitude !== '') {
      if (req.body.latitude === 'null') {
        latitude = null;
      } else {
        latitude = parseFloat(req.body.latitude);
        if (isNaN(latitude)) latitude = null;
      }
    }
    
    let longitude = null;
    if (req.body.longitude !== undefined && req.body.longitude !== null && req.body.longitude !== '') {
      if (req.body.longitude === 'null') {
        longitude = null;
      } else {
        longitude = parseFloat(req.body.longitude);
        if (isNaN(longitude)) longitude = null;
      }
    }
    
    let locationAddress = req.body.locationAddress || '';
    
    console.log('📌 PARSED GPS:', { latitude, longitude, locationAddress });

    const uploadedImages = [];
    
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      
      try {
        const b64 = Buffer.from(file.buffer).toString('base64');
        const dataURI = `data:${file.mimetype};base64,${b64}`;
        
        const result = await cloudinary.uploader.upload(dataURI, {
          folder: `services/${service._id}`,
          resource_type: 'image',
        });

        // ========== CRITICAL: Store GPS in multiple places for compatibility ==========
        const imageData = {
          url: result.secure_url,
          public_id: result.public_id,
          caption: req.body.caption || `Image ${service.images.length + i + 1}`,
          takenAt: new Date(),
          source: req.body.source === 'camera' ? 'camera' : 'gallery',
          // Primary GPS fields
          latitude: latitude,
          longitude: longitude,
          locationAddress: locationAddress,
          simpleAddress: locationAddress,
          // Backup location object
          location: {
            lat: latitude,
            lng: longitude,
            address: locationAddress
          }
        };

        console.log(`✅ Image ${i+1} saved with GPS:`, { 
          lat: imageData.latitude, 
          lng: imageData.longitude,
          address: imageData.locationAddress
        });
        
        uploadedImages.push(imageData);

      } catch (uploadError) {
        console.error(`Upload failed for file ${i}:`, uploadError);
      }
    }

    if (uploadedImages.length === 0) {
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to upload any images' 
      });
    }

    service.images.push(...uploadedImages);
    await service.save();

    console.log(`✅ ${uploadedImages.length} images saved with GPS data`);

    res.json({
      success: true,
      message: `${uploadedImages.length} image(s) uploaded successfully`,
      images: uploadedImages,
      service: {
        _id: service._id,
        imagesCount: service.images.length
      }
    });

  } catch (error) {
    console.error('❌ UPLOAD ERROR:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Upload failed: ' + error.message 
    });
  }
});

// Get service images
router.get('/:id/images', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access images for this service'
      });
    }

    res.json({
      success: true,
      images: service.images || []
    });

  } catch (error) {
    console.error('Get images error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching images'
    });
  }
});

// Add meter reading
router.post('/:id/meter-readings', auth, async (req, res) => {
  try {
    const { startReading, endReading } = req.body;

    if (!startReading || !endReading) {
      return res.status(400).json({
        success: false,
        message: 'Both start and end readings are required'
      });
    }

    if (parseFloat(endReading) <= parseFloat(startReading)) {
      return res.status(400).json({
        success: false,
        message: 'End reading must be greater than start reading'
      });
    }

    const service = await Service.findById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add meter readings to this service'
      });
    }

    let locationData = {
      type: 'manual',
      coordinates: { lat: null, lng: null },
      address: 'Location not captured'
    };

    const meterReading = {
      date: new Date(),
      dayNumber: service.meterReadings.length + 1,
      startReading: parseFloat(startReading),
      endReading: parseFloat(endReading),
      unit: 'km',
      location: locationData,
      recordedBy: req.user._id
    };

    service.meterReadings.push(meterReading);
    await service.save();
    await service.populate('meterReadings.recordedBy', 'username email');

    res.json({
      success: true,
      message: 'Meter reading added successfully',
      meterReading,
      service
    });

  } catch (error) {
    console.error('Add meter reading error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding meter reading: ' + error.message
    });
  }
});

// Delete meter reading
router.delete('/:id/meter-readings/:readingId', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete meter readings from this service'
      });
    }

    const readingIndex = service.meterReadings.findIndex(reading => 
      reading._id && reading._id.toString() === req.params.readingId
    );
    
    if (readingIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Meter reading not found in service'
      });
    }

    service.meterReadings.splice(readingIndex, 1);
    await service.save();

    res.json({
      success: true,
      message: 'Meter reading deleted successfully',
      service
    });

  } catch (error) {
    console.error('Delete meter reading error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting meter reading: ' + error.message
    });
  }
});

// Generate image fingerprint for duplicate detection
const generateImageFingerprint = async (imageBuffer) => {
  try {
    const image = sharp(imageBuffer);
    const thumbnail = await image
      .resize(32, 32, { fit: 'inside' })
      .grayscale()
      .raw()
      .toBuffer();
    
    const pixels = Array.from(thumbnail);
    const avg = pixels.reduce((sum, pixel) => sum + pixel, 0) / pixels.length;
    return Math.round(avg * 100) / 100;
  } catch (error) {
    console.error('Fingerprint generation error:', error);
    return 0;
  }
};

// Bulk image upload endpoint
router.post('/:id/bulk-images', auth, upload.array('images', 2000), async (req, res) => {
  const startTime = Date.now();
  const serviceId = req.params.id;
  
  try {
    if (!serviceId) {
      return res.status(400).json({
        success: false,
        message: 'Service ID is required'
      });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to upload images to this service'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No images provided'
      });
    }

    const latitude = req.body.latitude ? parseFloat(req.body.latitude) : null;
    const longitude = req.body.longitude ? parseFloat(req.body.longitude) : null;
    const filenames = Array.isArray(req.body.filenames) ? req.body.filenames : [];
    const captions = Array.isArray(req.body.captions) ? req.body.captions : [];
    
    let locationAddress = '';

    const batchId = Date.now();
    const uploadedImages = [];
    const failedImages = [];
    const duplicateImages = [];
    
    const validFiles = [];
    const validFileIndices = [];
    const imageFingerprints = new Set();
    
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      
      try {
        const fingerprint = await generateImageFingerprint(file.buffer);
        
        if (imageFingerprints.has(fingerprint)) {
          duplicateImages.push({
            filename: filenames[i] || file.originalname,
            index: i + 1,
            reason: 'Duplicate image content detected in this batch',
            fingerprint: fingerprint
          });
          continue;
        }
        
        imageFingerprints.add(fingerprint);
        validFiles.push(file);
        validFileIndices.push(i);
        
      } catch (fingerprintError) {
        validFiles.push(file);
        validFileIndices.push(i);
      }
    }
    
    if (validFiles.length === 0) {
      const duration = (Date.now() - startTime) / 1000;
      return res.json({
        success: true,
        message: `No images uploaded. Found ${duplicateImages.length} duplicate images in this batch.`,
        images: [],
        statistics: {
          totalProcessed: req.files.length,
          successfullyUploaded: 0,
          failed: 0,
          duplicates: duplicateImages.length,
          durationSeconds: duration.toFixed(2)
        },
        service: {
          _id: service._id,
          imagesCount: service.images.length
        }
      });
    }

    const BATCH_SIZE = 50;
    const uploadQueue = [];
    
    for (let i = 0; i < validFiles.length; i += BATCH_SIZE) {
      const batch = validFiles.slice(i, i + BATCH_SIZE);
      const batchIndices = validFileIndices.slice(i, i + BATCH_SIZE);
      
      const batchPromises = batch.map(async (file, batchIndex) => {
        const originalIndex = batchIndices[batchIndex];
        
        try {
          if (!file.mimetype.startsWith('image/')) {
            throw new Error('Not an image file');
          }

          const originalName = filenames[originalIndex] || file.originalname;
          const cleanName = originalName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
          const publicId = `service_${serviceId}_${batchId}_${originalIndex}_${cleanName}`;
          
          const currentFingerprint = await generateImageFingerprint(file.buffer);
          
          const result = await cloudinary.uploader.upload(
            `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
            {
              folder: `services/${serviceId}`,
              public_id: publicId,
              resource_type: 'image',
              timeout: 8000,
              quality: 'auto:eco',
              fetch_format: 'auto',
              transformation: [
                { width: 800, crop: 'limit' },
                { quality: 'auto:eco' }
              ]
            }
          );

          // ========== Store GPS data in bulk upload ==========
          const imageData = {
            url: result.secure_url,
            public_id: result.public_id,
            caption: captions[originalIndex] || `Image ${service.images.length + originalIndex + 1}`,
            originalName: originalName,
            takenAt: new Date(),
            source: 'bulk',
            latitude: latitude,
            longitude: longitude,
            locationAddress: locationAddress,
            simpleAddress: locationAddress,
            location: {
              lat: latitude,
              lng: longitude,
              address: locationAddress
            },
            size: file.size,
            mimetype: file.mimetype,
            uploadedBy: req.user._id,
            uploadedAt: new Date(),
            fingerprint: currentFingerprint
          };

          return { status: 'success', data: imageData };

        } catch (error) {
          return {
            status: 'failed',
            filename: file.originalname,
            error: error.message
          };
        }
      });

      uploadQueue.push(...batchPromises);
    }

    const allResults = await Promise.allSettled(uploadQueue);
    
    allResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const value = result.value;
        if (value.status === 'success') {
          uploadedImages.push(value.data);
        } else if (value.status === 'failed') {
          failedImages.push({
            filename: value.filename,
            error: value.error,
            index: index + 1
          });
        }
      } else {
        failedImages.push({
          filename: `File ${index}`,
          error: result.reason?.message || 'Unknown error',
          index: index + 1
        });
      }
    });

    const finalUploadedImages = [];
    const finalDuplicateImages = [];
    const uploadedFingerprints = new Set();
    
    for (const image of uploadedImages) {
      if (image.fingerprint) {
        if (uploadedFingerprints.has(image.fingerprint)) {
          finalDuplicateImages.push({
            filename: image.originalName,
            reason: 'Duplicate found in uploaded images',
            fingerprint: image.fingerprint
          });
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (deleteError) {}
          }
          continue;
        }
        uploadedFingerprints.add(image.fingerprint);
      }
      finalUploadedImages.push(image);
    }
    
    duplicateImages.push(...finalDuplicateImages);

    if (finalUploadedImages.length > 0) {
      await Service.updateOne(
        { _id: serviceId },
        { $push: { images: { $each: finalUploadedImages } } }
      );
    }

    const duration = (Date.now() - startTime) / 1000;
    const imagesPerSecond = finalUploadedImages.length / Math.max(duration, 0.1);

    let responseMessage = `Bulk upload complete!`;
    if (finalUploadedImages.length > 0) {
      responseMessage += ` ${finalUploadedImages.length} images uploaded in ${duration.toFixed(1)}s`;
    }
    if (duplicateImages.length > 0) {
      responseMessage += `\n🔄 ${duplicateImages.length} images not uploaded (duplicates)`;
    }
    if (failedImages.length > 0) {
      responseMessage += `\n❌ ${failedImages.length} images failed to upload`;
    }

    res.json({
      success: true,
      message: responseMessage,
      images: finalUploadedImages,
      statistics: {
        totalProcessed: req.files.length,
        successfullyUploaded: finalUploadedImages.length,
        failed: failedImages.length,
        duplicates: duplicateImages.length,
        durationSeconds: duration.toFixed(2),
        imagesPerSecond: imagesPerSecond.toFixed(1)
      },
      issues: {
        duplicates: duplicateImages.slice(0, 100),
        failed: failedImages.slice(0, 100)
      },
      service: {
        _id: service._id,
        imagesCount: service.images.length + finalUploadedImages.length
      }
    });

  } catch (error) {
    console.error('❌ BULK UPLOAD ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Bulk upload failed: ' + error.message
    });
  }
});

// Delete image endpoint
router.delete('/:id/images/:imageId', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete images from this service'
      });
    }

    if (!service.images || service.images.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No images found in service'
      });
    }

    let imageIndex = -1;
    let imageToDelete = null;

    for (let i = 0; i < service.images.length; i++) {
      const img = service.images[i];
      if (img._id && img._id.toString() === req.params.imageId) {
        imageIndex = i;
        imageToDelete = img;
        break;
      }
    }

    if (imageIndex === -1 || !imageToDelete) {
      return res.status(404).json({
        success: false,
        message: 'Image not found in service'
      });
    }

    if (imageToDelete.public_id) {
      try {
        await cloudinary.uploader.destroy(imageToDelete.public_id);
      } catch (cloudinaryError) {
        console.error('Cloudinary delete failed:', cloudinaryError.message);
      }
    }

    service.images.splice(imageIndex, 1);
    
    try {
      await Service.updateOne(
        { _id: service._id },
        { $pull: { images: { _id: req.params.imageId } } }
      );
    } catch (updateError) {
      service.markModified('images');
      await service.save({ validateBeforeSave: false });
    }

    res.json({
      success: true,
      message: 'Image deleted successfully',
      service: {
        _id: service._id,
        imagesCount: service.images.length
      }
    });

  } catch (error) {
    console.error('❌ DELETE IMAGE ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting image: ' + error.message
    });
  }
});

// Delete all images endpoint
router.delete('/:id/images-all', auth, async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const isAuthorized = 
      service.createdBy.toString() === req.user._id.toString() || 
      req.user.role === 'admin' ||
      (service.assignedTo && service.assignedTo.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete images from this service'
      });
    }

    if (!service.images || service.images.length === 0) {
      return res.json({
        success: true,
        message: 'No images to delete',
        service: {
          _id: service._id,
          imagesCount: 0
        }
      });
    }

    const stats = {
      totalDeleted: service.images.length,
      cloudinaryDeleted: 0,
      cloudinaryFailed: 0
    };

    const cloudinaryPromises = service.images
      .filter(img => img.public_id)
      .map(async (img) => {
        try {
          await cloudinary.uploader.destroy(img.public_id);
          stats.cloudinaryDeleted++;
        } catch (error) {
          stats.cloudinaryFailed++;
        }
      });

    await Promise.allSettled(cloudinaryPromises);
    
    service.images = [];
    await service.save();

    res.json({
      success: true,
      message: `Successfully deleted all ${stats.totalDeleted} images`,
      statistics: stats,
      service: {
        _id: service._id,
        imagesCount: 0
      }
    });

  } catch (error) {
    console.error('❌ DELETE ALL IMAGES ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting all images: ' + error.message
    });
  }
});

module.exports = router;