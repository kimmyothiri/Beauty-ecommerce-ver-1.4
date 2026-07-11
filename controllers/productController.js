const ProductModel = require('../models/ProductModel');

class ProductController {
  // Get all products
  static async getProducts(req, res) {
    try {
      const products = await ProductModel.findAll(true);
      
      // Add images
      for (const product of products) {
        const images = await ProductModel.getImages(product.product_id);
        product.image_url = images.find(img => img.is_primary === 1)?.image_url || null;
      }
      
      res.status(200).json(products);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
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

      res.status(200).json({
        ...product,
        variations,
        images,
        categories
      });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Create product
  static async createProduct(req, res) {
    try {
      const {
        product_name,
        supplier_id,
        brand_id,
        price,
        expiry_date,
        description,
        is_active = 1
      } = req.body;

      if (!product_name || !price) {
        return res.status(400).json({ message: "Product name and price are required" });
      }

      const productId = await ProductModel.create({
        product_name,
        supplier_id,
        brand_id,
        price,
        expiry_date,
        description,
        is_active
      });

      res.status(201).json({ 
        message: "Product created successfully", 
        product_id: productId 
      });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Update product
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const {
        product_name,
        supplier_id,
        brand_id,
        price,
        expiry_date,
        description,
        is_active
      } = req.body;

      const updated = await ProductModel.update(id, {
        product_name,
        supplier_id,
        brand_id,
        price,
        expiry_date,
        description,
        is_active
      });

      if (updated === 0) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.status(200).json({ message: "Product updated successfully" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Update stock
  static async updateStock(req, res) {
    try {
      const { id } = req.params;
      const { quantity } = req.body;

      if (quantity === undefined) {
        return res.status(400).json({ message: "Quantity is required" });
      }

      const newStock = await ProductModel.updateStock(id, quantity);
      
      if (newStock === null) {
        return res.status(404).json({ message: "No variation found for this product" });
      }

      res.status(200).json({ 
        message: "Stock updated successfully",
        new_stock: newStock
      });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Delete product
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      const deleted = await ProductModel.softDelete(id);

      if (deleted === 0) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get low stock products
  static async getLowStockProducts(req, res) {
    try {
      const threshold = req.query.threshold || 10;
      const products = await ProductModel.getLowStock(threshold);
      res.status(200).json(products);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Get expiring products
  static async getExpiringProducts(req, res) {
    try {
      const days = req.query.days || 30;
      const products = await ProductModel.getExpiring(days);
      res.status(200).json(products);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  // Search products
  static async searchProducts(req, res) {
    try {
      const { q } = req.query;
      
      if (!q) {
        return res.status(400).json({ message: "Search query is required" });
      }

      const products = await ProductModel.search(q);
      
      // Add images
      for (const product of products) {
        const images = await ProductModel.getImages(product.product_id);
        product.image_url = images.find(img => img.is_primary === 1)?.image_url || null;
      }
      
      res.status(200).json(products);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = ProductController;