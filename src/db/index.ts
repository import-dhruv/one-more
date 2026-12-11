import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function createPool(): Pool {
  if (!global._postgresPool) {
    const connectionString = process.env['DATABASE_URL'] || process.env['POSTGRES_URL'];

    if (connectionString) {
      // Hosted Postgres (Neon/Supabase/Vercel) is reachable over TLS. Plain
      // localhost connection strings must stay on plain HTTP-style sockets.
      const parsed = new URL(connectionString);
      const isLocal = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
      const needsSsl = parsed.searchParams.get('sslmode') === 'require' || !isLocal;
      // SSL is configured explicitly below; drop the URL flag so pg does not
      // emit its libpq-compatibility warning on every cold start.
      parsed.searchParams.delete('sslmode');

      global._postgresPool = new Pool({
        connectionString: parsed.toString(),
        ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
        options: '-c timezone=UTC',
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    } else {
      global._postgresPool = new Pool({
        host: process.env['SQL_HOST'],
        user: process.env['SQL_USER'],
        password: process.env['SQL_PASSWORD'],
        database: process.env['SQL_DB_NAME'],
        options: '-c timezone=UTC',
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
}

const pool = createPool();
export const db = drizzle(pool, { schema });
