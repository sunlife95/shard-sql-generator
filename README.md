# Shard SQL Generator

A command-line tool to generate sharded table SQL statements from a base SQL schema.

## Features

- Connect directly to MySQL, PostgreSQL, or SQLite databases
- Generate sharded table DDL from a single table definition
- Support custom shard naming patterns
- Export to file or stdout
- Validate generated SQL against target database

## Installation

```bash
npm install -g shard-sql-generator
# or
git clone https://github.com/your-username/shard-sql-generator.git
cd shard-sql-generator
npm install
```

## Usage

### Basic Usage

```bash
# Generate 10 shards from a SQL file
shard-sql-generator --sql "CREATE TABLE users (id INT, name VARCHAR(255));" --shards 10

# Read SQL from file and output to directory
shard-sql-generator --file schema.sql --shards 8 --output ./shards/

# Connect to database and validate
shard-sql-generator --sql "CREATE TABLE orders..." --shards 4 --validate --host localhost --port 3306 --user root --database myapp
```

### Options

| Option | Description | Default |
|--------|-------------|---------|
| `--sql` | SQL statement to shard | Required if --file not provided |
| `--file` | File containing SQL statement | |
| `--shards` | Number of shards to generate | 4 |
| `--prefix` | Table name prefix | `shard_` |
| `--pattern` | Naming pattern (`{prefix}{table}_{index}`) | `{table}_{index}` |
| `--output` | Output directory for generated files | stdout |
| `--validate` | Validate SQL against target database | false |
| `--db-type` | Database type (mysql, postgres, sqlite) | mysql |
| `--host` | Database host | localhost |
| `--port` | Database port | 3306 (mysql), 5432 (postgres), null (sqlite) |
| `--user` | Database user | |
| `--password` | Database password | |
| `--database` | Database name | |

## Examples

### Generate User Shards

```bash
shard-sql-generator --sql "CREATE TABLE users (id BIGINT PRIMARY KEY, email VARCHAR(255), created_at TIMESTAMP);" --shards 16 --prefix user_ --output ./migrations/
```

Output files:
- `./migrations/user_users_0.sql`
- `./migrations/user_users_1.sql`
- ...
- `./migrations/user_users_15.sql`

### Validate Against Production Database

```bash
shard-sql-generator --file order_schema.sql --shards 8 --validate --db-type postgres --host prod-db.example.com --port 5432 --user app_user --database ecommerce
```

## Supported Databases

- **MySQL** - Full support
- **PostgreSQL** - Full support  
- **SQLite** - Basic support (no validation)

## Development

```bash
git clone https://github.com/your-username/shard-sql-generator.git
cd shard-sql-generator
npm install
npm run build
node dist/index.js --help
```

## License

MIT