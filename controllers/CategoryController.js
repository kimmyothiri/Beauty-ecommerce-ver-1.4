const CategoryModel = require('../models/CategoryModel');

class CategoryController {
  static async getAll(req, res) {
    try {
      const categories = await CategoryModel.findAll();
      res.status(200).json(categories);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const { id } = req.params;
      const category = await CategoryModel.findById(id);

      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.status(200).json(category);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  static async getWithProducts(req, res) {
    try {
      const { id } = req.params;
      const category = await CategoryModel.findById(id);

      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }

      const products = await CategoryModel.getProducts(id);
      category.products = products;

      res.status(200).json(category);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  static async create(req, res) {
    try {
      const { category_name, description } = req.body;
      
      if (!category_name) {
        return res.status(400).json({ message: "Category name is required" });
      }
      
      const categoryId = await CategoryModel.create({ category_name, description });
      res.status(201).json({ 
        message: "Category created successfully", 
        category_id: categoryId 
      });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const { category_name, description } = req.body;
      
      const updated = await CategoryModel.update(id, { category_name, description });

      if (updated === 0) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.status(200).json({ message: "Category updated successfully" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted = await CategoryModel.delete(id);

      if (deleted === 0) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.status(200).json({ message: "Category deleted successfully" });
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = CategoryController;