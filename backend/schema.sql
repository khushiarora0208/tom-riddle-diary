-- Create the database if it does not exist
CREATE DATABASE IF NOT EXISTS riddle_diary;

-- Select the database
USE riddle_diary;

-- Create the messages table for logging user drawings and AI replies
CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  role ENUM('user', 'ai') NOT NULL,
  content_text TEXT NULL,
  image_base64 LONGTEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_session (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
