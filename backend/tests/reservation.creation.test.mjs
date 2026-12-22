import { test, mock } from "node:test";
import assert from "node:assert/strict";

let executedQueries = [];
let simulatePastSlot = false;
let connectionReleased = false;

const fakeDb = {
  async query(sql) {
    executedQueries.push(sql.trim());

    if (sql.includes("FROM services s")) {
      return {
        rows: [{
          id: 1,
          provider_id: 2,
          approved: true,
          provider_status: "approved",
        }],
      };
    }

    if (sql.includes("FROM availability_slots")) {
      return {
        rows: [{
          id: 10,
          provider_id: 2,
          service_id: 1,
          status: "available",
          slot_date: "2027-01-15",
          start_time: "09:00",
        }],
      };
    }

    if (sql.includes("AS is_past")) {
      return {
        rows: [{ is_past: simulatePastSlot }],
      };
    }

    if (sql.includes("INSERT INTO reservations")) {
      return {
        rows: [{
          id: 100,
          customer_id: 5,
          status: "confirmed",
        }],
      };
    }

    if (sql.includes("FROM providers")) {
      return {
        rows: [{ user_id: 2 }],
      };
    }

    return { rows: [] };
  },

  release() {
    connectionReleased = true;
  },
};

const fakePool = {
  async connect() {
    return fakeDb;
  },
};

mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: { pool: fakePool },
  }
);

mock.module(
  new URL("../src/config/email.js", import.meta.url).href,
  {
    exports: {
      sendMail: async () => {},
    },
  }
);

const { createReservationService } =
  await import("../src/services/reservation.service.js");

function resetTest() {
  executedQueries = [];
  simulatePastSlot = false;
  connectionReleased = false;
}

function reservationData() {
  return {
    customer_id: 5,
    listing_id: 1,
    slot_id: 10,
    payment_status: "completed",
  };
}

// TEST 1
test("Blocca prenotazioni di slot nel passato", async () => {
  resetTest();
  simulatePastSlot = true;

  await assert.rejects(
    createReservationService(reservationData()),
    /SLOT_IN_PAST/
  );

  assert.ok(executedQueries.includes("ROLLBACK"));

  assert.ok(
    !executedQueries.some((sql) =>
      sql.includes("UPDATE availability_slots")
    )
  );

  assert.ok(
    !executedQueries.some((sql) =>
      sql.includes("INSERT INTO reservations")
    )
  );

  assert.equal(connectionReleased, true);
});

// TEST 2
test("Consente prenotazioni di slot futuri", async () => {
  resetTest();

  const result = await createReservationService(
    reservationData()
  );

  assert.equal(result.status, "confirmed");

  assert.ok(executedQueries.includes("COMMIT"));

  assert.ok(
    executedQueries.some((sql) =>
      sql.includes("UPDATE availability_slots")
    )
  );

  assert.equal(connectionReleased, true);
});