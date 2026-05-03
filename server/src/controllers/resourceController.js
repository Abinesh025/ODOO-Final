const Resource = require('../models/Resource');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');

// GET /api/resources
const getAllResources = asyncHandler(async (req, res) => {
  const resources = await Resource.find().populate('organiser', 'name email').sort('-createdAt');
  res.json({ success: true, resources });
});

// GET /api/resources/:id
const getResourceById = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id).populate('organiser', 'name email');
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.json({ success: true, resource });
});

// POST /api/resources (Admin/Organiser only in routes)
const createResource = asyncHandler(async (req, res) => {
  const { name, type, description, organiser, capacity } = req.body;
  if (!name || !organiser) throw new ApiError(400, 'Name and organiser are required');
  const resource = await Resource.create({ name, type, description, organiser, capacity });
  res.status(201).json({ success: true, resource });
});

// PUT /api/resources/:id
const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.json({ success: true, resource });
});

// DELETE /api/resources/:id
const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.json({ success: true, message: 'Resource deleted successfully' });
});

module.exports = {
  getAllResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
};
