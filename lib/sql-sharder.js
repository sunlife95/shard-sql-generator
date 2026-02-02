class SQLSharder {
  /**
   * Generate sharded SQL statements from input SQL
   * @param {string} inputSql - Original SQL statement
   * @param {number} shardCount - Number of shards to create
   * @param {string} shardKey - Column name to use for sharding
   * @returns {Array<string>} - Array of sharded SQL statements
   */
  generateShardedSql(inputSql, shardCount, shardKey) {
    const trimmedSql = inputSql.trim();
    const upperSql = trimmedSql.toUpperCase();
    
    try {
      if (upperSql.startsWith('SELECT')) {
        return this._generateSelectShards(trimmedSql, shardCount, shardKey);
      } else if (upperSql.startsWith('INSERT')) {
        return this._generateInsertShards(trimmedSql, shardCount, shardKey);
      } else if (upperSql.startsWith('UPDATE')) {
        return this._generateUpdateShards(trimmedSql, shardCount, shardKey);
      } else if (upperSql.startsWith('DELETE')) {
        return this._generateDeleteShards(trimmedSql, shardCount, shardKey);
      } else {
        // For unsupported or complex SQL, return original for each shard
        return Array(shardCount).fill(trimmedSql);
      }
    } catch (error) {
      console.warn(`Sharding failed, returning original SQL for all shards: ${error.message}`);
      return Array(shardCount).fill(trimmedSql);
    }
  }

  _generateSelectShards(sql, shardCount, shardKey) {
    const shardedSqls = [];
    const upperSql = sql.toUpperCase();
    const whereIndex = upperSql.indexOf(' WHERE ');
    
    for (let i = 0; i < shardCount; i++) {
      const shardCondition = `${shardKey} % ${shardCount} = ${i}`;
      
      if (whereIndex > -1) {
        // Existing WHERE clause - add shard condition with AND
        const modifiedSql = sql.substring(0, whereIndex + 7) + 
                          `(${sql.substring(whereIndex + 7)}) AND ${shardCondition}`;
        shardedSqls.push(modifiedSql);
      } else {
        // No WHERE clause - add one
        const fromIndex = upperSql.indexOf(' FROM ');
        if (fromIndex > -1) {
          // Find the end of the FROM clause (first space after FROM table)
          const afterFrom = sql.substring(fromIndex + 6);
          const firstSpace = afterFrom.search(/\s/);
          if (firstSpace > -1) {
            const tableName = afterFrom.substring(0, firstSpace);
            const rest = afterFrom.substring(firstSpace);
            const modifiedSql = sql.substring(0, fromIndex + 6) + 
                              `${tableName} WHERE ${shardCondition}${rest}`;
            shardedSqls.push(modifiedSql);
          } else {
            // FROM is at the end
            shardedSqls.push(`${sql} WHERE ${shardCondition}`);
          }
        } else {
          shardedSqls.push(`${sql} WHERE ${shardCondition}`);
        }
      }
    }
    
    return shardedSqls;
  }

  _generateInsertShards(sql, shardCount, shardKey) {
    // INSERT statements typically don't need sharding at SQL level
    // The application should route based on the shard key value
    // Return original SQL for all shards as template
    return Array(shardCount).fill(sql);
  }

  _generateUpdateShards(sql, shardCount, shardKey) {
    const shardedSqls = [];
    const upperSql = sql.toUpperCase();
    const whereIndex = upperSql.indexOf(' WHERE ');
    const setIndex = upperSql.indexOf(' SET ');
    
    if (setIndex === -1) {
      // Invalid UPDATE syntax
      return Array(shardCount).fill(sql);
    }
    
    for (let i = 0; i < shardCount; i++) {
      const shardCondition = `${shardKey} % ${shardCount} = ${i}`;
      
      if (whereIndex > -1) {
        // Existing WHERE clause
        const modifiedSql = sql.substring(0, whereIndex + 7) + 
                          `(${sql.substring(whereIndex + 7)}) AND ${shardCondition}`;
        shardedSqls.push(modifiedSql);
      } else {
        // No WHERE clause - add one after SET
        const setEnd = setIndex + sql.substring(setIndex).search(/\s[A-Z]/);
        if (setEnd > setIndex) {
          const modifiedSql = sql.substring(0, setEnd) + 
                            ` WHERE ${shardCondition}${sql.substring(setEnd)}`;
          shardedSqls.push(modifiedSql);
        } else {
          shardedSqls.push(`${sql} WHERE ${shardCondition}`);
        }
      }
    }
    
    return shardedSqls;
  }

  _generateDeleteShards(sql, shardCount, shardKey) {
    const shardedSqls = [];
    const upperSql = sql.toUpperCase();
    const whereIndex = upperSql.indexOf(' WHERE ');
    const fromIndex = upperSql.indexOf(' FROM ');
    
    if (fromIndex === -1) {
      // DELETE without FROM (MySQL style: DELETE FROM table)
      return Array(shardCount).fill(sql);
    }
    
    for (let i = 0; i < shardCount; i++) {
      const shardCondition = `${shardKey} % ${shardCount} = ${i}`;
      
      if (whereIndex > -1) {
        // Existing WHERE clause
        const modifiedSql = sql.substring(0, whereIndex + 7) + 
                          `(${sql.substring(whereIndex + 7)}) AND ${shardCondition}`;
        shardedSqls.push(modifiedSql);
      } else {
        // No WHERE clause - add one after FROM
        const afterFrom = sql.substring(fromIndex + 6);
        const firstSpace = afterFrom.search(/\s/);
        if (firstSpace > -1) {
          const tableName = afterFrom.substring(0, firstSpace);
          const rest = afterFrom.substring(firstSpace);
          const modifiedSql = sql.substring(0, fromIndex + 6) + 
                            `${tableName} WHERE ${shardCondition}${rest}`;
          shardedSqls.push(modifiedSql);
        } else {
          shardedSqls.push(`${sql} WHERE ${shardCondition}`);
        }
      }
    }
    
    return shardedSqls;
  }
}

module.exports = new SQLSharder();