const express = require('express');
const router = express.Router();
const Worker = require('../models/Worker');

// Get all workers
router.get('/', async (req, res) => {
  try {
    console.log('📥 GET /api/workers - Fetching all workers');
    const workers = await Worker.find().sort({ createdAt: -1 });
    console.log(`✅ Found ${workers.length} workers`);
    res.json(workers);
  } catch (error) {
    console.error('❌ Error fetching workers:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
});

// Get single worker
router.get('/:id', async (req, res) => {
  try {
    console.log(`📥 GET /api/workers/${req.params.id}`);
    const worker = await Worker.findById(req.params.id);
    if (!worker) {
      return res.status(404).json({ 
        success: false,
        message: 'Worker not found' 
      });
    }
    res.json(worker);
  } catch (error) {
    console.error('❌ Error fetching worker:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
});

// Create new worker
router.post('/', async (req, res) => {
  try {
    console.log('📥 POST /api/workers - Creating new worker');
    console.log('📦 Request body:', req.body);
    
    const workerData = req.body;
    
    // If service type is mobile-vans, validate vehicle details
    if (workerData.serviceType === 'mobile-vans' && 
        (!workerData.vehicleDetails || !workerData.vehicleDetails.vehicleNumber)) {
      return res.status(400).json({ 
        success: false,
        message: 'Vehicle number is required for mobile-vans service' 
      });
    }

    // Check if worker with same aadhar already exists
    const existingWorker = await Worker.findOne({ aadharNumber: workerData.aadharNumber });
    if (existingWorker) {
      return res.status(400).json({
        success: false,
        message: 'Worker with this Aadhar number already exists'
      });
    }

    const worker = new Worker(workerData);
    const newWorker = await worker.save();
    console.log('✅ Worker created:', newWorker._id);
    res.status(201).json(newWorker);
  } catch (error) {
    console.error('❌ Error creating worker:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

// Update worker
router.put('/:id', async (req, res) => {
  try {
    console.log(`📥 PUT /api/workers/${req.params.id}`);
    console.log('📦 Request body:', req.body);
    
    const worker = await Worker.findById(req.params.id);
    if (!worker) {
      return res.status(404).json({ 
        success: false,
        message: 'Worker not found' 
      });
    }

    Object.assign(worker, req.body);
    worker.updatedAt = Date.now();
    const updatedWorker = await worker.save();
    console.log('✅ Worker updated:', updatedWorker._id);
    res.json(updatedWorker);
  } catch (error) {
    console.error('❌ Error updating worker:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

// Delete worker
router.delete('/:id', async (req, res) => {
  try {
    console.log(`📥 DELETE /api/workers/${req.params.id}`);
    const worker = await Worker.findById(req.params.id);
    if (!worker) {
      return res.status(404).json({ 
        success: false,
        message: 'Worker not found' 
      });
    }
    
    await worker.deleteOne();
    console.log('✅ Worker deleted:', req.params.id);
    res.json({ 
      success: true,
      message: 'Worker deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting worker:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
});

module.exports = router;