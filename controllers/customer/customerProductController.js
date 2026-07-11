// src/controllers/customer/CustomerProductController.js

const ProductModel = require('../../models/ProductModel');
const CategoryModel = require('../../models/CategoryModel');
const db = require('../../config/db');

class CustomerProductController {
  // ✅ Get all products with filtering (original method)
  static async getAllProducts(req, res) {
    try {
      const { category, brand, search, min_price, max_price, sort, limit } = req.query;
      
      let products = await ProductModel.findAll(true);
      
      // Category filter - handle both ID and name
      if (category) {
        const isNumeric = !isNaN(category);
        
        let categoryProducts;
        if (isNumeric) {
          categoryProducts = await CategoryModel.getProducts(parseInt(category));
        } else {
          const allCategories = await CategoryModel.findAll();
          const foundCategory = allCategories.find(c => 
            c.category_name?.toLowerCase() === category.toLowerCase() ||
            c.name?.toLowerCase() === category.toLowerCase()
          );
          
          if (foundCategory) {
            const categoryId = foundCategory.category_id || foundCategory.id;
            categoryProducts = await CategoryModel.getProducts(categoryId);
          } else {
            return res.json([]);
          }
        }
        
        const productIds = categoryProducts.map(p => p.product_id);
        products = products.filter(p => productIds.includes(p.product_id));
      }
      
      if (brand) {
        products = products.filter(p => p.brand_id == brand);
      }
      
      if (search) {
        const searchResults = await ProductModel.search(search);
        const productIds = searchResults.map(p => p.product_id);
        products = products.filter(p => productIds.includes(p.product_id));
      }
      
      if (min_price) {
        products = products.filter(p => p.price >= parseFloat(min_price));
      }
      
      if (max_price) {
        products = products.filter(p => p.price <= parseFloat(max_price));
      }
      
      // Sort
      if (sort === 'price_low') {
        products.sort((a, b) => a.price - b.price);
      } else if (sort === 'price_high') {
        products.sort((a, b) => b.price - a.price);
      } else {
        products.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
      
      // Limit
      if (limit) {
        products = products.slice(0, parseInt(limit));
      }
      
      // Add images
      for (const product of products) {
        const images = await ProductModel.getImages(product.product_id);
        product.image_url = images.find(img => img.is_primary === 1)?.image_url || null;
      }
      
      console.log(`📦 Found ${products.length} products for category: ${category || 'all'}`);
      res.json(products);
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({ message: error.message });
    }
  }

// src/controllers/customer/CustomerProductController.js

static async getAllProductsWithCategories(req, res) {
  try {
    const { category, brand, search, min_price, max_price, sort, limit } = req.query;
    
    console.log('📡 Filtering with:', { category, brand, search, sort });
    
    let products = [];
    
    // If category is provided, get products from that category directly
    if (category) {
      console.log(`🔍 Getting products for category: "${category}"`);
      
      // Find the category by name
      const allCategories = await CategoryModel.findAll();
      console.log('📋 All categories:', allCategories.map(c => ({ 
        id: c.category_id || c.id, 
        name: c.category_name || c.name 
      })));
      
      const foundCategory = allCategories.find(c => {
        const catName = (c.category_name || c.name || '').toLowerCase().trim();
        return catName === category.toLowerCase().trim();
      });
      
      if (!foundCategory) {
        console.log(`❌ Category "${category}" not found`);
        return res.json([]);
      }
      
      const categoryId = foundCategory.category_id || foundCategory.id;
      console.log(`📂 Found category: ID=${categoryId}, Name=${foundCategory.category_name || foundCategory.name}`);
      
      // ✅ DIRECT QUERY: Get products with this category
      const [categoryProducts] = await db.query(`
        SELECT 
          p.*,
          COALESCE(b.brand_name, 'Unknown') as brand_name,
          (SELECT image_url FROM product_image WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url
        FROM product p
        JOIN product_category pc ON p.product_id = pc.product_id
        LEFT JOIN brand b ON p.brand_id = b.brand_id
        WHERE pc.category_id = ? AND p.is_active = 1
        ORDER BY p.created_at DESC
      `, [categoryId]);
      
      console.log(`📦 Found ${categoryProducts.length} products in category "${category}"`);
      products = categoryProducts;
      
      // Add category info to each product
      for (const product of products) {
        product.category_name = foundCategory.category_name || foundCategory.name;
        product.category_id = foundCategory.category_id || foundCategory.id;
      }
      
    } else {
      // No category filter - get all products
      console.log('📦 Getting all products');
      products = await ProductModel.findAll(true);
      
      // Add category info
      for (const product of products) {
        const categories = await ProductModel.getCategories(product.product_id);
        if (categories && categories.length > 0) {
          product.category_name = categories[0].category_name || categories[0].name;
          product.category_id = categories[0].category_id || categories[0].id;
        }
      }
    }
    
    // Apply additional filters (brand, price, etc.)
    if (brand) {
      products = products.filter(p => p.brand_id == brand);
    }
    
    if (search) {
      const searchResults = await ProductModel.search(search);
      const productIds = searchResults.map(p => p.product_id);
      products = products.filter(p => productIds.includes(p.product_id));
    }
    
    if (min_price) {
      products = products.filter(p => p.price >= parseFloat(min_price));
    }
    
    if (max_price) {
      products = products.filter(p => p.price <= parseFloat(max_price));
    }
    
    // Sort
    if (sort === 'price_low') {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_high') {
      products.sort((a, b) => b.price - a.price);
    } else {
      products.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    
    if (limit) {
      products = products.slice(0, parseInt(limit));
    }
    
    // Ensure images are added
    for (const product of products) {
      if (!product.image_url) {
        const images = await ProductModel.getImages(product.product_id);
        product.image_url = images.find(img => img.is_primary === 1)?.image_url || null;
      }
    }
    
    console.log(`✅ Returning ${products.length} products`);
    res.json(products);
  } catch (error) {
    console.error('❌ Get products error:', error);
    res.status(500).json({ message: error.message });
  }
}

  // Get single product
  static async getProductById(req, res) {
    try {
      const { id } = req.params;
      
      const product = await ProductModel.findById(id);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      const variations = await ProductModel.getVariations(id);
      const images = await ProductModel.getImages(id);
      const categories = await ProductModel.getCategories(id);
      
      res.json({
        ...product,
        images: images || [],
        variations: variations || [],
        categories: categories || []
      });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // Get products by category
static async getProductsByCategory(req, res) {
  try {
    const { id } = req.params;
    console.log(`🔍 Getting products for category ID: ${id}`);
    
    // Direct query for category products
    const [products] = await db.query(`
      SELECT 
        p.*,
        COALESCE(b.brand_name, 'Unknown') as brand_name,
        (SELECT image_url FROM product_image WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url
      FROM product p
      JOIN product_category pc ON p.product_id = pc.product_id
      LEFT JOIN brand b ON p.brand_id = b.brand_id
      WHERE pc.category_id = ? AND p.is_active = 1
      ORDER BY p.created_at DESC
    `, [id]);
    
    console.log(`📦 Found ${products.length} products in category ${id}`);
    res.json(products);
  } catch (error) {
    console.error('Get products by category error:', error);
    res.status(500).json({ message: error.message });
  }
}

  // Get all categories
  static async getAllCategories(req, res) {
    try {
      const categories = await CategoryModel.findAll();
      res.json(categories);
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // ✅ FIXED: Get all brands - returns both formats for compatibility
  static async getAllBrands(req, res) {
    try {
      const [brands] = await db.query(`
        SELECT 
          b.brand_id,
          b.brand_id as id,
          b.brand_name,
          b.brand_name as name,
          COUNT(DISTINCT p.product_id) as product_count
        FROM brand b
        LEFT JOIN product p ON b.brand_id = p.brand_id AND p.is_active = 1
        GROUP BY b.brand_id
        ORDER BY b.brand_name ASC
      `);
      
      console.log(`📦 Found ${brands.length} brands`);
      res.json(brands);
    } catch (error) {
      console.error('Get brands error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // Search products
  static async searchProducts(req, res) {
    try {
      const { q, limit } = req.query;
      
      if (!q || q.length === 0) {
        return res.json([]);
      }

      const products = await ProductModel.search(q);
      const limitNum = parseInt(limit) || 10;
      
      for (const product of products.slice(0, limitNum)) {
        const images = await ProductModel.getImages(product.product_id);
        product.image_url = images.find(img => img.is_primary === 1)?.image_url || null;
      }
      
      res.json(products.slice(0, limitNum));
    } catch (error) {
      console.error('Search error:', error);
      res.status(500).json({ message: error.message });
    }
  }

  // Best sellers
  static async getBestSellers(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 4;

      const [countResult] = await db.query(`
        SELECT COUNT(*) as total FROM product WHERE is_active = 1
      `);
      
      const totalProducts = countResult[0]?.total || 0;
      console.log(`📊 Total active products: ${totalProducts}`);

      if (totalProducts === 0) {
        return res.json({
          success: true,
          data: [],
          message: 'No products found'
        });
      }

      const sql = `
        SELECT 
          p.product_id as id,
          p.product_name as name,
          p.price as price,
          COALESCE(b.brand_name, 'Brand') as brand,
          0 as rating,
          0 as review_count,
          0 as units_sold,
          COALESCE(pi.image_url, 'https://via.placeholder.com/400') as image_url,
          0 as discount_percentage
        FROM product p
        LEFT JOIN brand b ON p.brand_id = b.brand_id
        LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_primary = 1
        WHERE p.is_active = 1
        ORDER BY p.product_id DESC
        LIMIT ?
      `;

      const [products] = await db.query(sql, [limit]);
      
      console.log(`📦 Best sellers returned: ${products.length}`);

      res.json({
        success: true,
        data: products,
        total: totalProducts
      });
    } catch (error) {
      console.error('❌ Get best sellers error:', error);
      res.json({
        success: false,
        message: error.message,
        data: []
      });
    }
  }
}

module.exports = CustomerProductController;