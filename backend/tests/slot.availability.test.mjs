import { test, mock } from "node:test";
import assert from "node:assert/strict";

let executedQueries = [];

const fakePool = {
  async query(sql) {
    executedQueries.push(sql);

    return {
      rows: [],
    };
  },
};

mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: {
      pool: fakePool,
    },
  }
);

mock.module(
  new URL("../src/services/slot.service.js", import.meta.url).href,
  {
    exports: {
      createSlotService: async () => {},
      getMySlotsService: async () => {},
      deleteSlotService: async () => {},
    },
  }
);

const { getAvailableSlots } =
  await import("../src/controllers/slot.controller.js");

test("Filtra gli slot già iniziati", async () => {
  executedQueries = [];

  let responseData = null;

  const req = {
    params: {
      id: 1,
    },
  };

  const res = {
    json(data) {
      responseData = data;
    },
    status() {
      return this;
    },
  };

  await getAvailableSlots(req, res);

  assert.deepEqual(responseData, []);

  assert.equal(executedQueries.length, 1);

  const sql = executedQueries[0];

  assert.ok(
    sql.includes(
      "(slot_date + start_time)"
    )
  );

  assert.ok(
    sql.includes(
      "Europe/Rome"
    )
  );

  assert.ok(
    sql.includes(
      "status = 'available'"
    )
  );

  assert.ok(
    sql.includes(
      "NOT EXISTS"
    )
  );
});