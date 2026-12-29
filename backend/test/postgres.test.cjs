const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Client } = require("pg");
const express = require("express");
const { postgresUrls, probeDatabase } = require("../src/postgres");
const { registerStudio } = require("../src/studio");

test("Prisma direct and pooled URLs retain the same credentials and verified TLS", () => {
  for (const host of ["db.prisma.io", "pooled.db.prisma.io"]) {
    const urls = postgresUrls(`postgres://test:a%40b%3Ac@${host}:5432/postgres?sslmode=require`);
    for (const [mode, name] of [["direct", "db.prisma.io"], ["runtime", "pooled.db.prisma.io"]]) {
      const client = new Client({ connectionString: urls[mode] });
      assert.equal(client.host, name);
      assert.equal(client.database, "postgres");
      assert.equal(client.user, "test");
      assert.equal(client.password, "a@b:c");
      assert.equal(new URL(urls[mode]).searchParams.get("sslmode"), "verify-full");
      assert.ok(client.ssl && client.ssl.rejectUnauthorized !== false);
    }
  }
});

test("local Postgres settings stay intact and malformed URLs fail without logging credentials", () => {
  const url = "postgresql://dev:example@localhost:55432/aura_test?sslmode=disable";
  assert.deepEqual(postgresUrls(url), { direct: url, runtime: url });
  for (const invalid of [undefined, "secret", "postgres://secret@db.prisma.io/postgres", "https://secret@example.com"]) {
    assert.throws(() => postgresUrls(invalid), (error) =>
      error.message.includes("DATABASE_URL") && !error.message.includes("secret"));
  }
});

test("the DB probe checks the connected host and releases the client even on query failure", async () => {
  let released = 0;
  const client = {
    host: "pooled.db.prisma.io", ssl: {},
    query: async (sql) => assert.equal(sql, "SELECT 1"),
    release: () => released++,
  };
  const pool = { connect: async () => client };
  assert.equal(await probeDatabase(pool), "prisma-postgres");
  client.host = "db.prisma.io.example.com";
  assert.equal(await probeDatabase(pool), "postgresql");
  client.query = async () => { throw Error("offline"); };
  await assert.rejects(probeDatabase(pool), /offline/);
  assert.equal(released, 3);
});

test("database outages return 503 without exposing internal details or failing liveness", async (t) => {
  const app = express();
  registerStudio(app, { connect: async () => { throw Error("private database error"); } });
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/health`;
  const response = await fetch(url + "/db");
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "ERROR" });
  assert.equal((await fetch(url)).status, 200);
});
