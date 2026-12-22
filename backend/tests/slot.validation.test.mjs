import { test, mock } from "node:test";
import assert from "node:assert/strict";

let executedQueries = [];
let simulatePastSlot = false;
const fakePool = {
  async query(sql) {
    executedQueries.push(sql);

    // Controllo data e ora nel passato
    if (sql.includes("AS is_past")) {
  return {
    rows: [{ is_past: simulatePastSlot }],
  };
}
    // Controllo sovrapposizioni
    if (sql.includes("SELECT id")) {
      return { rows: [] };
    }

    // Creazione slot
    if (sql.includes("INSERT INTO availability_slots")) {
      return {
        rows: [{ id: 1 }],
      };
    }

    return { rows: [] };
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

const { createSlotService } =
  await import("../src/services/slot.service.js");

function resetTest() {
  executedQueries = [];
}

function slotData(start_time, end_time) {
  return {
    provider_id: 1,
    service_id: 1,
    date: "2027-01-15",
    start_time,
    end_time,
  };
}

test("Accetta uno slot a mezzanotte", async () => {
  resetTest();

  const result = await createSlotService(
    slotData("00:00", "01:00")
  );

  assert.equal(result.id, 1);
  assert.equal(executedQueries.length, 3);
});

test("Accetta uno slot diurno", async () => {
  resetTest();

  const result = await createSlotService(
    slotData("09:00", "10:00")
  );

  assert.equal(result.id, 1);
  assert.equal(executedQueries.length, 3);
});

test("Blocca uno slot con durata zero", async () => {
  resetTest();

  await assert.rejects(
    createSlotService(slotData("00:00", "00:00")),
    /INVALID_SLOT_TIME/
  );

  assert.equal(executedQueries.length, 0);
});

test("Blocca un orario finale precedente", async () => {
  resetTest();

  await assert.rejects(
    createSlotService(slotData("15:00", "14:00")),
    /INVALID_SLOT_TIME/
  );

  assert.equal(executedQueries.length, 0);
});

test("Blocca orari impossibili", async () => {
  resetTest();

  await assert.rejects(
    createSlotService(slotData("25:90", "26:00")),
    /INVALID_SLOT_TIME/
  );

  assert.equal(executedQueries.length, 0);
});
test("Blocca la creazione di slot nel passato", async () => {
  resetTest();

  simulatePastSlot = true;

  try {
    await assert.rejects(
      createSlotService(
        slotData("09:00", "10:00")
      ),
      /SLOT_IN_PAST/
    );

    assert.equal(
      executedQueries.length,
      1,
      "Deve fermarsi dopo il controllo della data"
    );

    assert.ok(
      !executedQueries.some((sql) =>
        sql.includes("INSERT INTO availability_slots")
      ),
      "Non deve creare lo slot"
    );
  } finally {
    simulatePastSlot = false;
  }
});