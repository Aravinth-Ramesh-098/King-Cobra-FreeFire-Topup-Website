const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const cron = require('node-cron');
const logger = require('./logger');

class BackupManager {
  constructor() {
    this.backupDir = path.join(__dirname, '../../backups');
    this.init();
  }

  async init() {
    try {
      await fs.mkdir(this.backupDir, { recursive: true });
      logger.info('Backup directory initialized');
    } catch (error) {
      logger.error('Failed to create backup directory:', error);
    }
  }

  async createDatabaseBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(this.backupDir, `db-backup-${timestamp}.gz`);

    return new Promise((resolve, reject) => {
      const mongoUri = process.env.MONGO_URI;
      const command = `mongodump --uri="${mongoUri}" --archive="${backupFile}" --gzip`;

      exec(command, (error) => {
        if (error) {
          logger.error('Database backup failed:', error);
          reject(error);
        } else {
          logger.info(`Database backup created: ${backupFile}`);
          resolve(backupFile);
        }
      });
    });
  }

  async createFileBackup() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(
      this.backupDir,
      `files-backup-${timestamp}.tar.gz`
    );
    const sourceDir = path.join(__dirname, '../../public/uploads');

    return new Promise((resolve, reject) => {
      const command = `tar -czf "${backupFile}" -C "${path.dirname(sourceDir)}" uploads`;

      exec(command, (error) => {
        if (error) {
          logger.error('File backup failed:', error);
          reject(error);
        } else {
          logger.info(`File backup created: ${backupFile}`);
          resolve(backupFile);
        }
      });
    });
  }

  async cleanupOldBackups(daysToKeep = 7) {
    try {
      const files = await fs.readdir(this.backupDir);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      for (const file of files) {
        const filePath = path.join(this.backupDir, file);
        const stats = await fs.stat(filePath);

        if (stats.mtime < cutoffDate) {
          await fs.unlink(filePath);
          logger.info(`Deleted old backup: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Error cleaning up old backups:', error);
    }
  }

  startScheduledBackups() {
    // Daily database backup at 2 AM
    cron.schedule('0 2 * * *', async () => {
      try {
        logger.info('Starting scheduled database backup');
        await this.createDatabaseBackup();
        await this.cleanupOldBackups();
      } catch (error) {
        logger.error('Scheduled database backup failed:', error);
      }
    });

    // Weekly file backup on Sundays at 3 AM
    cron.schedule('0 3 * * 0', async () => {
      try {
        logger.info('Starting scheduled file backup');
        await this.createFileBackup();
      } catch (error) {
        logger.error('Scheduled file backup failed:', error);
      }
    });

    logger.info('Scheduled backups initialized');
  }

  async createFullBackup() {
    try {
      logger.info('Creating full backup');
      const [dbBackup, fileBackup] = await Promise.all([
        this.createDatabaseBackup(),
        this.createFileBackup(),
      ]);

      logger.info('Full backup completed successfully');
      return { dbBackup, fileBackup };
    } catch (error) {
      logger.error('Full backup failed:', error);
      throw error;
    }
  }
}

const backupManager = new BackupManager();

module.exports = backupManager;
