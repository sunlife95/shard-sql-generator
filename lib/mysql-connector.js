const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

class MySQLConnector {
  constructor() {
    this.connection = null;
  }

  async connect() {
    try {
      this.connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });
      console.log('Connected to MySQL database');
    } catch (error) {
      throw new Error(`MySQL connection failed: ${error.message}`);
    }
  }

  async disconnect() {
    if (this.connection) {
      await this.connection.end();
      console.log('Disconnected from MySQL database');
    }
  }

  async listTables() {
    const [rows] = await this.connection.execute(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = ?`,
      [process.env.DB_NAME]
    );
    return rows.map(row => row.table_name);
  }

  async getTableStructure(tableName) {
    const [rows] = await this.connection.execute(
      `DESCRIBE \`${tableName}\``
    );
    return rows.map(row => ({
      Field: row.Field,
      Type: row.Type,
      Null: row.Null,
      Key: row.Key,
      Default: row.Default,
      Extra: row.Extra
    }));
  }

  async executeQuery(sql) {
    const [rows] = await this.connection.execute(sql);
    return rows;
  }
}

module.exports = new MySQLConnector();