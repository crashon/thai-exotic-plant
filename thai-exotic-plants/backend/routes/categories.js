const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { validateCategory, validate } = require('../middleware/validators');

/**
 * @route   GET /api/categories
 * @desc    Get all categories (flat list with filtering)
 * @access  Public
 * @query   active, featured, parent, search, sort
 */
router.get('/', categoryController.getCategories);

/**
 * @route   GET /api/categories/tree
 * @desc    Get category tree (hierarchical structure)
 * @access  Public
 * @query   active - Filter by active status
 */
router.get('/tree', categoryController.getCategoryTree);

/**
 * @route   GET /api/categories/slug/:slug
 * @desc    Get category by slug (URL-friendly identifier)
 * @access  Public
 * @param   slug - Category slug
 */
router.get('/slug/:slug', categoryController.getCategoryBySlug);

/**
 * @route   GET /api/categories/:id
 * @desc    Get category by ID with subcategories
 * @access  Public
 * @param   id - Category ID
 */
router.get('/:id', categoryController.getCategory);

/**
 * @route   POST /api/categories
 * @desc    Create a new category (Admin only)
 * @access  Private (Admin only)
 * @body    name, description, parent, image, icon, order
 */
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  validateCategory,
  validate,
  categoryController.createCategory
);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update category details (Admin only)
 * @access  Private (Admin only)
 * @param   id - Category ID
 * @body    Fields to update
 */
router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  validateCategory,
  validate,
  categoryController.updateCategory
);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete category (Admin only) - Soft delete or prevent if has products
 * @access  Private (Admin only)
 * @param   id - Category ID
 */
router.delete(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  categoryController.deleteCategory
);

/**
 * @route   PUT /api/categories/reorder
 * @desc    Reorder categories (Admin only)
 * @access  Private (Admin only)
 * @body    categories - Array of {id, order} objects
 */
router.put(
  '/reorder',
  authenticate,
  authorizeRoles('admin'),
  categoryController.reorderCategories
);

module.exports = router;
