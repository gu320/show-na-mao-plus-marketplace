export function enforceProductionDatabaseTls(connectionString, environment) {
  if (environment !== 'production') return;

  let connectionUrl;
  try {
    connectionUrl = new URL(connectionString || '');
  } catch {
    throw new Error('Produção exige DATABASE_URL PostgreSQL com sslmode=verify-full.');
  }

  const sslModes = connectionUrl.searchParams.getAll('sslmode');
  if (
    !['postgres:', 'postgresql:'].includes(connectionUrl.protocol) ||
    sslModes.length !== 1 ||
    sslModes[0].toLowerCase() !== 'verify-full'
  ) {
    throw new Error('Produção exige DATABASE_URL PostgreSQL com sslmode=verify-full.');
  }
}
