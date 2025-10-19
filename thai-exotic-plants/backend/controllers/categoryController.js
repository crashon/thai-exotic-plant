const Category = require('../models/Category');
const Product = require('../models/Product');

// @desc    Get all categories
// @route   GET /api/v1/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    let query = {};

    // Filter by active status
    if (req.query.isActive !== undefined) {
      query.isActive = req.query.isActive;
    }

    // Filter by parent (get root categories or subcategories)
    if (req.query.parent) {
      query.parent = req.query.parent;
    } else if (req.query.root === 'true') {
      query.parent = null;
    }

    const categories = await Category.find(query)
      .populate('parent', 'name nameEn')
      .populate('productsCount')
      .sort('order name');

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category tree (hierarchical structure)
// @route   GET /api/v1/categories/tree
// @access  Public
exports.getCategoryTree = async (req, res, next) => {
  try {
    // Get all active categories
    const categories = await Category.find({ isActive: true })
      .populate('productsCount')
      .sort('order name');

    // Build tree structure
    const categoryMap = {};
    const tree = [];

    // First pass: create map
    categories.forEach(category => {
      categoryMap[category._id] = {
        ...category.toObject(),
        children: []
      };
    });

    // Second pass: build tree
    categories.forEach(category => {
      if (category.parent) {
        const parent = categoryMap[category.parent];
        if (parent) {
          parent.children.push(categoryMap[category._id]);
        }
      } else {
        tree.push(categoryMap[category._id]);
      }
    });

    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single category
// @route   GET /api/v1/categories/:id
// @access  Public
exports.getCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate('parent', 'name nameEn')
      .populate('subcategories')
      .populate('productsCount');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '카테고리를 찾을 수 없습니다'
      });
    }

    // Get sample products from this category
    const products = await Product.find({ 
      category: category._id, 
      isActive: true 
    })
      .limit(8)
      .select('name koreanName price images');

    res.status(200).json({
      success: true,
      data: {
        ...category.toObject(),
        sampleProducts: products
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category by slug
// @route   GET /api/v1/categories/slug/:slug
// @access  Public
exports.getCategoryBySlug = async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug })
      .populate('parent', 'name nameEn')
      .populate('subcategories')
      .populate('productsCount');

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '카테고리를 찾을 수 없습니다'
      });
    }

    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new category
// @route   POST /api/v1/categories
// @access  Private (Admin)
exports.createCategory = async (req, res, next) => {
  try {
    const { name, nameEn, description, icon, parent, order } = req.body;

    // If parent specified, check if it exists
    if (parent) {
      const parentCategory = await Category.findById(parent);
      if (!parentCategory) {
        return res.status(404).json({
          success: false,
          message: '상위 카테고리를 찾을 수 없습니다'
        });
      }
    }

    const category = await Category.create({
      name,
      nameEn,
      description,
      icon,
      parent,
      order
    });

    res.status(201).json({
      success: true,
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
// @route   PUT /api/v1/categories/:id
// @access  Private (Admin)
exports.updateCategory = async (req, res, next) => {
  try {
    let category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '카테고리를 찾을 수 없습니다'
      });
    }

    // If parent is being changed, check if it exists
    if (req.body.parent) {
      // Check if not setting parent to itself or its descendant
      if (req.body.parent === req.params.id) {
        return res.status(400).json({
          success: false,
          message: '카테고리를 자기 자신의 하위로 설정할 수 없습니다'
        });
      }

      const parentCategory = await Category.findById(req.body.parent);
      if (!parentCategory) {
        return res.status(404).json({
          success: false,
          message: '상위 카테고리를 찾을 수 없습니다'
        });
      }
    }

    category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
// @route   DELETE /api/v1/categories/:id
// @access  Private (Admin)
exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '카테고리를 찾을 수 없습니다'
      });
    }

    // Check if category has products
    const productsCount = await Product.countDocuments({ category: category._id });
    if (productsCount > 0) {
      return res.status(400).json({
        success: false,
        message: '상품이 있는 카테고리는 삭제할 수 없습니다. 먼저 모든 상품을 다른 카테고리로 이동해주세요.'
      });
    }

    // Check if category has subcategories
    const subcategoriesCount = await Category.countDocuments({ parent: category._id });
    if (subcategoriesCount > 0) {
      return res.status(400).json({
        success: false,
        message: '하위 카테고리가 있는 카테고리는 삭제할 수 없습니다. 먼저 하위 카테고리를 삭제하거나 이동해주세요.'
      });
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: '카테고리가 삭제되었습니다'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder categories
// @route   PUT /api/v1/categories/reorder
// @access  Private (Admin)
exports.reorderCategories = async (req, res, next) => {
  try {
    const { categories } = req.body; // Array of { id, order }

    if (!Array.isArray(categories)) {
      return res.status(400).json({
        success: false,
        message: '카테고리 배열이 필요합니다'
      });
    }

    // Update order for each category
    const updatePromises = categories.map(({ id, order }) => {
      return Category.findByIdAndUpdate(id, { order }, { new: true });
    });

    await Promise.all(updatePromises);

    const updatedCategories = await Category.find().sort('order name');

    res.status(200).json({
      success: true,
      data: updatedCategories
    });
  } catch (error) {
    next(error);
  }
};
