const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

class PGConnector {
  constructor() {
    this.client = null;
  }

  async connect() {
    try {
      this.client = new Client({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
      });
      await this.client.connect();
      console.log('Connected to PostgreSQL database');
    } catch (error) {
      throw new Error(`PostgreSQL connection failed: ${error.message}`);
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.end();
      console.log('Disconnected from PostgreSQL database');
    }
  }

  async listTables() {
    const result = await this.client.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );
    return result.rows.map(row => row.tablename);
  }

  async getTableStructure(tableName) {
    const result = await this.client.query(
      `SELECT column_name, data_type, is_nullable, column_default, 
              CASE WHEN EXISTS (
                SELECT 1 FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
                WHERE tc.table_name = $1 AND kcu.column_name = columns.column_name AND tc.constraint_type = 'PRIMARY KEY'
              ) THEN 'PRI' ELSE '' END as key
       FROM information_schema.columns 
       WHERE table_name = $1
       ORDER BY ordinal_position`,
      [tableName]
    );
    return result.rows.map(row => ({
      Field: row.column_name,
      Type: row.data_type,
      Null: row.is_nullable === 'YES' ? 'YES' : 'NO',
      Key: row.key,
      Default: row.column_default,
      Extra: ''
    }));
  }

  async executeQuery(sql) {
    const result = await this.client.query(sql);
    return result.rows;
  }
}

module.exports = new PGConnector();