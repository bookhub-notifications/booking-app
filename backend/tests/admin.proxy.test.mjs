import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

test("Express proxy configuration", async (t) => {
  const createApp = (trustProxy) => {
    const app = express();

    app.set("trust proxy", trustProxy);

    app.get("/test-ip", (req, res) => {
      res.json({
        ip: req.ip,
      });
    });

    return app;
  };

  await t.test("Proxy non attendibile", async () => {
    const app = createApp(false);

    const response = await request(app)
      .get("/test-ip")
      .set("X-Forwarded-For", "203.0.113.10");

    assert.equal(response.status, 200);

    assert.notEqual(
      response.body.ip,
      "203.0.113.10"
    );
  });

  await t.test("Un proxy attendibile", async () => {
    const app = createApp(1);

    const response = await request(app)
      .get("/test-ip")
      .set("X-Forwarded-For", "203.0.113.10");

    assert.equal(response.status, 200);

    assert.equal(
      response.body.ip,
      "203.0.113.10"
    );
  });

  await t.test("Header con più proxy", async () => {
    const app = createApp(1);

    const response = await request(app)
      .get("/test-ip")
      .set(
        "X-Forwarded-For",
        "203.0.113.10, 198.51.100.20"
      );

    assert.equal(response.status, 200);

    assert.equal(
      response.body.ip,
      "198.51.100.20"
    );
  });
});