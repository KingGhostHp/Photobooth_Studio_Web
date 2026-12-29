const DIRECT = "db.prisma.io";
const POOLED = "pooled.db.prisma.io";

// Prisma issues a single credential for both TCP endpoints. Other Postgres
// providers (including the local Docker setup) keep their original URL.
function postgresUrls(input) {
  const value = input?.trim();
  let url;
  try {
    url = new URL(value);
  } catch {
    // URL parser errors can include the password.
    throw new Error("DATABASE_URL must contain a PostgreSQL connection string.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname)
    throw new Error("DATABASE_URL must use postgres:// or postgresql://.");
  if (![DIRECT, POOLED].includes(url.hostname.toLowerCase()))
    return { runtime: value, direct: value };
  if (!url.username || !url.password || url.pathname.length < 2)
    throw new Error("Incomplete Prisma Postgres credentials in DATABASE_URL.");
  // Make certificate and hostname checks explicit across pg versions.
  url.searchParams.set("sslmode", "verify-full");
  url.hostname = DIRECT;
  const direct = url.href;
  url.hostname = POOLED;
  return { runtime: url.href, direct };
}

// Inspect the same pg client that executed the probe. Never return connection
// parameters, a tenant identifier or an error message to the public route.
async function probeDatabase(pool) {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
    return [DIRECT, POOLED].includes(client.host) && client.ssl
      ? "prisma-postgres"
      : "postgresql";
  } finally {
    client.release();
  }
}

module.exports = { postgresUrls, probeDatabase };
