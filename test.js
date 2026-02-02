const fs = require('fs');
const path = require('path');
const sqlSharder = require('./lib/sql-sharder');

// Test cases
const testCases = [
  {
    name: 'Simple SELECT',
    sql: 'SELECT * FROM users WHERE status = "active"',
    shardCount: 4,
    shardKey: 'id'
  },
  {
    name: 'SELECT without WHERE',
    sql: 'SELECT id, name FROM products',
    shardCount: 3,
    shardKey: 'product_id'
  },
  {
    name: 'UPDATE with WHERE',
    sql: 'UPDATE orders SET status = "shipped" WHERE created_at > "2023-01-01"',
    shardCount: 2,
    shardKey: 'order_id'
  },
  {
    name: 'DELETE without WHERE',
    sql: 'DELETE FROM temp_data',
    shardCount: 5,
    shardKey: 'id'
  }
];

console.log('Running SQL Sharding Tests...\n');

testCases.forEach((testCase, index) => {
  console.log(`Test ${index + 1}: ${testCase.name}`);
  console.log(`Input SQL: ${testCase.sql}`);
  
  try {
    const shardedSqls = sqlSharder.generateShardedSql(
      testCase.sql,
      testCase.shardCount,
      testCase.shardKey
    );
    
    console.log(`Generated ${shardedSqls.length} sharded SQL statements:`);
    shardedSqls.forEach((sql, i) => {
      console.log(`  Shard ${i}: ${sql}`);
    });
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }
  
  console.log('---\n');
});

// Test output directory creation
const testOutputDir = './test-output';
if (!fs.existsSync(testOutputDir)) {
  fs.mkdirSync(testOutputDir, { recursive: true });
}

// Write test results to files
const simpleSelect = 'SELECT * FROM users WHERE status = "active"';
const shardedResults = sqlSharder.generateShardedSql(simpleSelect, 4, 'id');

shardedResults.forEach((sql, i) => {
  const filepath = path.join(testOutputDir, `test_shard_${i}.sql`);
  fs.writeFileSync(filepath, sql);
});

console.log(`Test files written to ${testOutputDir}/`);