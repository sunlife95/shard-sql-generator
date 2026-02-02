#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { program } = require('commander');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Database connectors
const mysqlConnector = require('./lib/mysql-connector');
const pgConnector = require('./lib/pg-connector');

// SQL sharding logic
const sqlSharder = require('./lib/sql-sharder');

program
  .name('shard-sql-generator')
  .description('Generate sharded SQL statements from input SQL')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate sharded SQL from input file or direct SQL')
  .option('-f, --file <file>', 'Input SQL file path')
  .option('-s, --sql <sql>', 'Direct SQL input')
  .option('-o, --output <dir>', 'Output directory for sharded SQL files', './output')
  .option('--shard-count <count>', 'Number of shards', process.env.SHARD_COUNT || '4')
  .option('--shard-key <key>', 'Shard key column', process.env.SHARD_KEY || 'id')
  .action(async (options) => {
    try {
      let inputSql;
      if (options.file) {
        inputSql = fs.readFileSync(options.file, 'utf8');
      } else if (options.sql) {
        inputSql = options.sql;
      } else {
        console.error('Error: Please provide either --file or --sql option');
        process.exit(1);
      }

      // Parse shard count
      const shardCount = parseInt(options.shardCount, 10);
      if (isNaN(shardCount) || shardCount <= 0) {
        throw new Error('Invalid shard count');
      }

      // Generate sharded SQL
      const shardedSqls = sqlSharder.generateShardedSql(
        inputSql,
        shardCount,
        options.shardKey
      );

      // Ensure output directory exists
      if (!fs.existsSync(options.output)) {
        fs.mkdirSync(options.output, { recursive: true });
      }

      // Write sharded SQL files
      shardedSqls.forEach((sql, index) => {
        const filename = `shard_${index}.sql`;
        const filepath = path.join(options.output, filename);
        fs.writeFileSync(filepath, sql);
        console.log(`Generated: ${filepath}`);
      });

      console.log(`Successfully generated ${shardedSqls.length} sharded SQL files`);
    } catch (error) {
      console.error('Error generating sharded SQL:', error.message);
      process.exit(1);
    }
  });

program
  .command('connect')
  .description('Connect to database and analyze table structure')
  .option('--table <table>', 'Table name to analyze')
  .action(async (options) => {
    try {
      const dbType = process.env.DB_TYPE || 'mysql';
      let connector;

      switch (dbType.toLowerCase()) {
        case 'mysql':
          connector = mysqlConnector;
          break;
        case 'postgresql':
        case 'postgres':
        case 'pg':
          connector = pgConnector;
          break;
        default:
          throw new Error(`Unsupported database type: ${dbType}`);
      }

      await connector.connect();
      
      if (options.table) {
        const structure = await connector.getTableStructure(options.table);
        console.log(`Table structure for ${options.table}:`);
        console.log(JSON.stringify(structure, null, 2));
      } else {
        const tables = await connector.listTables();
        console.log('Available tables:');
        tables.forEach(table => console.log(`- ${table}`));
      }

      await connector.disconnect();
    } catch (error) {
      console.error('Database connection error:', error.message);
      process.exit(1);
    }
  });

program.parse();