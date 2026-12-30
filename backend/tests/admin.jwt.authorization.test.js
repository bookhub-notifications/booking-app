import jwt from "jsonwebtoken";
import verifyAdminToken from "../src/middleware/verifyAdminToken.js";
import { JWT_SECRET } from "../src/config/env.js";

describe("Admin JWT Authorization Security", () => {
  test("Rifiuta un JWT valido di un cliente", () => {
    const token = jwt.sign(
      {
        id: 5,
        email: "cliente@example.com",
        role: "customer",
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    const req = {
      headers: {
        authorization: `Bearer ${token}`,
      },
    };

    let statusCode = null;
    let responseData = null;
    let nextCalled = false;

    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        responseData = data;
        return this;
      },
    };

    verifyAdminToken(req, res, () => {
      nextCalled = true;
    });

    expect(statusCode).toBe(403);
    expect(nextCalled).toBe(false);
    expect(responseData.success).toBe(false);
  });
});