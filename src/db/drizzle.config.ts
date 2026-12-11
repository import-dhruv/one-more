import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env['DATABASE_URL'] || process.env['POSTGRES_URL'];

function credentials() {
  if (connectionString) {
    const parsed = new URL(connectionString);
    const isLocal = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
    const needsSsl = parsed.searchParams.get('sslmode') === 'require' || !isLocal;
    parsed.searchParams.delete('sslmode');
    return { url: parsed.toString(), ssl: needsSsl };
  }

  const sqlHost = process.env['SQL_HOST'];
  const sqlDbName = process.env['SQL_DB_NAME'];
  const user = process.env['SQL_USER'] || process.env['SQL_ADMIN_USER'];
  const password = process.env['SQL_PASSWORD'] || process.env['SQL_ADMIN_PASSWORD'];

  if (!sqlHost) throw new Error('SQL_HOST or DATABASE_URL must be set in environment variables.');
  if (!sqlDbName) throw new Error('SQL_DB_NAME or DATABASE_URL must be set in environment variables.');
  if (!user) throw new Error('SQL_USER/SQL_ADMIN_USER must be set in environment variables.');
  if (!password) throw new Error('SQL_PASSWORD/SQL_ADMIN_PASSWORD must be set in environment variables.');

  return { host: sqlHost, user, password, database: sqlDbName, ssl: false };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: credentials(),
  verbose: true,
});
