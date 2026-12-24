const fs = require('fs');
const path = require('path');

/**
 * Both backends expose the same interface:
 *   query(sql, params) -> { rows }
 *   tx(fn)             -> runs fn({ query }) in a transaction
 *   exec(sql)          -> runs several statements (only inside tx, for migrations)
 */
function postgres(connectionString, options = {}) {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000, ...options });
  pool.on('error', (err) => console.error('Idle database connection failed:', err.message));
  return {
    query: (sql, params) => pool.query(sql, params),
    async tx(fn) {
      const client = await pool.connect();
      let broken;
      try {
        await client.query('BEGIN');
        const result = await fn({
          query: (sql, params) => client.query(sql, params),
          exec: (sql) => client.query(sql)
        });
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch((e) => { broken = e; });
        throw err;
      } finally {
        client.release(broken);
      }
    },
    close: () => pool.end()
  };
}

/** Real PostgreSQL compiled to run inside Node, for local work and tests. */
async function embedded(dataDir) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dataDir) fs.mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(dataDir ? path.join(dataDir, 'pg') : undefined);
  return {
    query: (sql, params) => lite.query(sql, params),
    tx: (fn) => lite.transaction((t) => fn({
      query: (sql, params) => t.query(sql, params),
      exec: (sql) => t.exec(sql)
    })),
    close: () => lite.close()
  };
}

async function migrate(db) {
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  await db.tx(async (t) => {
    // Stops two servers starting together from both migrating.
    await t.query('SELECT pg_advisory_xact_lock(727001)');
    await t.exec('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
    const { rows } = await t.query('SELECT name FROM migrations');
    const done = new Set(rows.map((r) => r.name));
    for (const file of files) {
      if (done.has(file)) continue;
      await t.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
      await t.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
      console.log(`Applied migration ${file}`);
    }
  });
}

module.exports = { postgres, embedded, migrate };
