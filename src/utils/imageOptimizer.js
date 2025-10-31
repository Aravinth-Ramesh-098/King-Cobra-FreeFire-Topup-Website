const fs = require('fs').promises;
const path = require('path');
const logger = require('./logger');

// Sharp is optional - fallback to original if not available
let sharp;
try {
  sharp = require('sharp');
} catch (error) {
  logger.warn('Sharp not available, image optimization disabled');
}

class ImageOptimizer {
  constructor() {
    this.uploadDir = path.join(__dirname, '../../public/uploads');
    this.optimizedDir = path.join(__dirname, '../../public/uploads/optimized');
    this.init();
  }

  async init() {
    try {
      await fs.mkdir(this.optimizedDir, { recursive: true });
      logger.info('Image optimizer directories initialized');
    } catch (error) {
      logger.error('Failed to create image optimizer directories:', error);
    }
  }

  async optimizeImage(inputPath, outputPath = null) {
    // If sharp is not available, just return the input path
    if (!sharp) {
      logger.info('Sharp not available, skipping image optimization');
      return inputPath;
    }

    try {
      const filename = path.basename(inputPath);
      const output = outputPath || path.join(this.optimizedDir, filename);
      const ext = path.extname(filename).toLowerCase();

      let sharpInstance = sharp(inputPath)
        .resize(800, 600, {
          fit: 'inside',
          withoutEnlargement: true,
        });

      // Handle different image formats
      if (ext === '.jpg' || ext === '.jpeg') {
        sharpInstance = sharpInstance.jpeg({ quality: 80, progressive: true });
      } else if (ext === '.png') {
        sharpInstance = sharpInstance.png({ quality: 80, compressionLevel: 8 });
      } else if (ext === '.webp') {
        sharpInstance = sharpInstance.webp({ quality: 80 });
      } else if (ext === '.gif') {
        // For GIF, just resize without changing format to preserve animation
        sharpInstance = sharpInstance.gif();
      } else if (ext === '.bmp') {
        // Convert BMP to PNG
        sharpInstance = sharpInstance.png({ quality: 80, compressionLevel: 8 });
      } else {
        // Default to JPEG for unknown formats
        sharpInstance = sharpInstance.jpeg({ quality: 80, progressive: true });
      }

      await sharpInstance.toFile(output);

      // Get file sizes for logging
      const inputStats = await fs.stat(inputPath);
      const outputStats = await fs.stat(output);

      logger.info(`Image optimized: ${filename} (${inputStats.size} -> ${outputStats.size} bytes)`);

      return output;
    } catch (error) {
      logger.error('Image optimization failed:', error);
      throw error;
    }
  }

  async optimizeScreenshot(filename) {
    const inputPath = path.join(this.uploadDir, filename);
    const optimizedPath = path.join(this.optimizedDir, filename);

    try {
      await this.optimizeImage(inputPath, optimizedPath);
      return `/uploads/optimized/${filename}`;
    } catch (error) {
      logger.error(`Failed to optimize screenshot ${filename}:`, error);
      // Return original path if optimization fails
      return `/uploads/${filename}`;
    }
  }

  async batchOptimize() {
    try {
      const files = await fs.readdir(this.uploadDir);
      const imageFiles = files.filter(file =>
        /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(file)
      );

      logger.info(`Starting batch optimization of ${imageFiles.length} images`);

      const optimizations = imageFiles.map(filename =>
        this.optimizeScreenshot(filename)
      );

      await Promise.all(optimizations);
      logger.info('Batch image optimization completed');
    } catch (error) {
      logger.error('Batch image optimization failed:', error);
    }
  }

  // Clean up old optimized images (older than 30 days)
  async cleanupOldOptimized(daysToKeep = 30) {
    try {
      const files = await fs.readdir(this.optimizedDir);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      for (const file of files) {
        const filePath = path.join(this.optimizedDir, file);
        const stats = await fs.stat(filePath);

        if (stats.mtime < cutoffDate) {
          await fs.unlink(filePath);
          logger.info(`Deleted old optimized image: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Error cleaning up old optimized images:', error);
    }
  }
}

const imageOptimizer = new ImageOptimizer();

module.exports = imageOptimizer;