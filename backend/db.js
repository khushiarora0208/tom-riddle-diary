const mysql = require('mysql2/promise');
require('dotenv').config();

// Support local configuration and Railway automatic DB provisioning variables
const dbHost = process.env.MYSQLHOST || process.env.DB_HOST || 'localhost';
const dbUser = process.env.MYSQLUSER || process.env.DB_USER || 'root';
const dbPass = process.env.MYSQLPASSWORD || process.env.DB_PASS || 'khushi';
const dbName = process.env.MYSQLDATABASE || process.env.DB_NAME || 'riddle_diary';
const dbPort = process.env.MYSQLPORT || 3306;

let pool = null;

/**
 * Initializes the database.
 * 1. Connects to MySQL without specifying a database to create the database if it doesn't exist.
 * 2. Creates the connection pool specifying the database.
 * 3. Creates the messages table if it doesn't exist.
 */
async function initializeDB() {
  try {
    // Connect to MySQL server without DB name first
    const tempConnection = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPass,
      port: dbPort
    });

    console.log('Connected to MySQL server. Checking/creating database...');
    await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await tempConnection.end();
    console.log(`Database "${dbName}" verified/created.`);

    // Establish the connection pool
    pool = mysql.createPool({
      host: dbHost,
      user: dbUser,
      password: dbPass,
      database: dbName,
      port: dbPort,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Create the table if it does not exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(255) NOT NULL,
        role ENUM('user', 'ai') NOT NULL,
        content_text TEXT NULL,
        image_base64 LONGTEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_session (session_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    
    await pool.query(createTableQuery);
    console.log('Database tables verified/created successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

// Helper query function
async function query(sql, params) {
  if (!pool) {
    throw new Error('Database pool has not been initialized yet.');
  }
  const [results] = await pool.execute(sql, params);
  return results;
}

module.exports = {
  initializeDB,
  query,
  getPool: () => pool
};
