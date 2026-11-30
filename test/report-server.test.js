import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, writeFile, rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import http from "node:http";
import {reportServer} from "../src/report-server.js";

const sha = "a".repeat(64);
const key = "test-key-1234567890";
const report = {schemaVersion: 1, producer: "Ghidra RexExport", program: {name: "f", language: "x86", format: "ELF", sha256: sha}, truncated: false, functions: [], calls: []};

function request(port, path, {method = "GET", auth = "Bearer " + key} = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({hostname: "127.0.0.1", port, path, method, headers: auth ? {authorization: auth} : {}}, res => {
      let body = "";
      res.on("data", chunk => body += chunk);
      res.on("end", () => {try {resolve({status: res.statusCode, body: JSON.parse(body)});} catch {resolve({status: res.statusCode, body});}});
    });
    req.on("error", reject);
    req.end();
  });
}

function listen(server) {
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}

test("invalid configuration throws", () => {
  assert.throws(() => reportServer({directory: "/tmp", key: "short"}), /Invalid server configuration/);
  assert.throws(() => reportServer({directory: "/tmp", key: ""}), /Invalid server configuration/);
  assert.throws(() => reportServer({directory: "", key}), /Invalid server configuration/);
});

test("auth, methods, health, ghidra report and missing report", async () => {
  const dir = await mkdtemp(join(tmpdir(), "rex-server-"));
  await writeFile(join(dir, sha + ".json"), JSON.stringify(report));
  const server = reportServer({directory: dir, key});
  const port = await listen(server);
  try {
    const noAuth = await request(port, "/v1/health", {auth: null});
    assert.equal(noAuth.status, 401);

    const wrongAuth = await request(port, "/v1/health", {auth: "Bearer wrong-key-xxxxxxxxx"});
    assert.equal(wrongAuth.status, 401);

    const health = await request(port, "/v1/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.protocol, 1);
    assert.equal(health.body.status, "ok");
    assert.deepEqual(health.body.providers, ["ghidra-report"]);

    const post = await request(port, "/v1/health", {method: "POST"});
    assert.equal(post.status, 405);

    const notFound = await request(port, "/v1/unknown");
    assert.equal(notFound.status, 404);

    const validReport = await request(port, "/v1/ghidra/reports/" + sha);
    assert.equal(validReport.status, 200);
    assert.equal(validReport.body.program.sha256, sha);

    const missingReport = await request(port, "/v1/ghidra/reports/" + "b".repeat(64));
    assert.equal(missingReport.status, 404);
  } finally {
    server.close();
    await rm(dir, {recursive: true, force: true});
  }
});

test("health includes native provider when nativeDirectory is set", async () => {
  const dir = await mkdtemp(join(tmpdir(), "rex-server-"));
  const server = reportServer({directory: dir, key, nativeDirectory: dir});
  const port = await listen(server);
  try {
    const health = await request(port, "/v1/health");
    assert.equal(health.status, 200);
    assert.ok(health.body.providers.includes("native-analysis"));
  } finally {
    server.close();
    await rm(dir, {recursive: true, force: true});
  }
});
