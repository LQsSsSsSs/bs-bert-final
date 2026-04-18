-- CVSS-BERT-System MySQL bootstrap + upgrade script
-- Target: MySQL 8.0 (idempotent)

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS bert_system
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bert_system;

CREATE TABLE IF NOT EXISTS bert_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  query_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  input_description TEXT NOT NULL,
  predicted_vuln_type VARCHAR(255) NOT NULL,
  severity_level VARCHAR(50) NOT NULL,
  source_ip VARCHAR(64) NOT NULL,
  analysis_mode VARCHAR(32) NULL,
  model_name VARCHAR(128) NULL,
  training_method VARCHAR(64) NULL,
  model_version VARCHAR(64) NULL,
  model_profile VARCHAR(128) NULL,
  cwe_title VARCHAR(255) NULL,
  cwe_description TEXT NULL,
  cwe_url VARCHAR(512) NULL,
  PRIMARY KEY (id),
  KEY idx_query_time (query_time),
  KEY idx_source_ip (source_ip),
  KEY idx_severity_level (severity_level),
  KEY idx_training_method (training_method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Keep existing deployments aligned with current schema.
SET @schema_name = DATABASE();

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'analysis_mode') = 0,
  'ALTER TABLE bert_logs ADD COLUMN analysis_mode VARCHAR(32) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE bert_logs
SET analysis_mode = 'direct'
WHERE analysis_mode IS NULL;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'model_name') = 0,
  'ALTER TABLE bert_logs ADD COLUMN model_name VARCHAR(128) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'cwe_title') = 0,
  'ALTER TABLE bert_logs ADD COLUMN cwe_title VARCHAR(255) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'cwe_description') = 0,
  'ALTER TABLE bert_logs ADD COLUMN cwe_description TEXT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'cwe_url') = 0,
  'ALTER TABLE bert_logs ADD COLUMN cwe_url VARCHAR(512) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'training_method') = 0,
  'ALTER TABLE bert_logs ADD COLUMN training_method VARCHAR(64) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'model_version') = 0,
  'ALTER TABLE bert_logs ADD COLUMN model_version VARCHAR(64) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND COLUMN_NAME = 'model_profile') = 0,
  'ALTER TABLE bert_logs ADD COLUMN model_profile VARCHAR(128) NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
  (SELECT COUNT(*) FROM information_schema.STATISTICS
   WHERE TABLE_SCHEMA = @schema_name
     AND TABLE_NAME = 'bert_logs'
     AND INDEX_NAME = 'idx_training_method') = 0,
  'ALTER TABLE bert_logs ADD INDEX idx_training_method (training_method)',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
