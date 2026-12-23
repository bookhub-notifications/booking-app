import { test, mock } from "node:test";
import assert from "node:assert/strict";

// Database simulato
let reservationData = null;
let executedQueries = [];
let sentEmails = [];
let operationLog = [];
let simulateCommitFailure = false;
let simulateLateCancellation = false;
const fakeDb = {
  async query(sql) {
    executedQueries.push(sql);
    operationLog.push(sql.trim());

    if (sql.trim() === "COMMIT" && simulateCommitFailure) {
      throw new Error("Simulated COMMIT failure");
    }

    if (sql.includes("FROM reservations r")) {
  return {
    rows: reservationData
      ? [reservationData]
      : [],
  };
}

// Simulazione controllo delle 24 ore
if (sql.includes("AS too_late")) {
  return {
    rows: [
      {
        too_late: simulateLateCancellation,
      },
    ],
  };
}
return { rows: [] };
  },

  release() {},
};
const fakePool = {
  async connect() {
    return fakeDb;
  },
};

// Simuliamo PostgreSQL
mock.module(
  new URL("../src/config/db.js", import.meta.url).href,
  {
    exports: {
      pool: fakePool,
    },
  }
);

// Simuliamo il servizio email
mock.module(
  new URL("../src/config/email.js", import.meta.url).href,
  {
    exports: {
      sendMail: async (data) => {
  operationLog.push("EMAIL");
  sentEmails.push(data);
},
},
}
);

// Importiamo il servizio dopo aver creato i mock
const { cancelReservationService } =
  await import("../src/services/reservation.service.js");

function resetTest(data) {
  reservationData = data;
  executedQueries = [];
  sentEmails = [];
  operationLog = [];
  simulateCommitFailure = false;
  simulateLateCancellation = false;
}

function verifyNoChanges() {
  const updates = executedQueries.filter(
    (sql) => /^\s*UPDATE\b/i.test(sql)
  );

  assert.equal(
    updates.length,
    0,
    "Non devono essere eseguite query UPDATE"
  );

  assert.equal(
    sentEmails.length,
    0,
    "Non devono essere inviate email"
  );
}

// TEST 1
test("Blocca prenotazioni di altri clienti", async () => {
  resetTest({
    id: 100,
    customer_id: 65,
    status: "confirmed",
    slot_id: 10,
  });

  await assert.rejects(
    cancelReservationService(100, 3),
    /Non sei autorizzato/
  );

  verifyNoChanges();
});

// TEST 2
test("Blocca prenotazioni completate", async () => {
  resetTest({
    id: 101,
    customer_id: 65,
    status: "completed",
    slot_id: 11,
  });

  await assert.rejects(
    cancelReservationService(101, 65),
    /Only confirmed reservations/
  );

  verifyNoChanges();
});

// TEST 3
test("Blocca prenotazioni già annullate", async () => {
  resetTest({
    id: 102,
    customer_id: 65,
    status: "cancelled",
    slot_id: 12,
  });

  await assert.rejects(
    cancelReservationService(102, 65),
    /Only confirmed reservations/
  );

  verifyNoChanges();
});

// TEST 4
test("Blocca prenotazioni inesistenti", async () => {
  resetTest(null);

  await assert.rejects(
    cancelReservationService(999, 65),
    /Reservation not found/
  );

  verifyNoChanges();
});
// TEST 5
test("Consente al cliente di annullare la propria prenotazione confermata", async () => {
  resetTest({
    id: 103,
    customer_id: 65,
    status: "confirmed",
    slot_id: 13,
    service_title: "Servizio di prova",
    customer_email: "cliente@example.com",
    provider_email: "provider@example.com",
  });

  const result = await cancelReservationService(
    103,
    65
  );

  assert.equal(result.success, true);

  const updates = executedQueries.filter(
    (sql) => /^\s*UPDATE\b/i.test(sql)
  );

  assert.equal(updates.length, 2);

  assert.ok(
    updates.some((sql) =>
      sql.includes("UPDATE reservations")
    )
  );

  assert.ok(
    updates.some((sql) =>
      sql.includes("UPDATE availability_slots")
    )
  );

  assert.ok(
    executedQueries.some(
      (sql) => sql === "COMMIT"
    )
  );

  assert.equal(sentEmails.length, 2);
});
// TEST 6
test("Le email vengono inviate solo dopo COMMIT", async () => {
  resetTest({
    id: 104,
    customer_id: 65,
    status: "confirmed",
    slot_id: 14,
    service_title: "Servizio di prova",
    customer_email: "cliente@example.com",
    provider_email: "provider@example.com",
  });

  const result = await cancelReservationService(
    104,
    65
  );

  assert.equal(result.success, true);

  const commitIndex = operationLog.indexOf("COMMIT");
  const firstEmailIndex = operationLog.indexOf("EMAIL");

  assert.ok(
    commitIndex !== -1,
    "COMMIT deve essere eseguito"
  );

  assert.ok(
    firstEmailIndex > commitIndex,
    "Le email devono essere inviate dopo COMMIT"
  );

  assert.equal(sentEmails.length, 2);
});
// TEST 7
test("Non invia email se COMMIT fallisce", async () => {
  resetTest({
    id: 105,
    customer_id: 65,
    status: "confirmed",
    slot_id: 15,
    service_title: "Servizio di prova",
    customer_email: "cliente@example.com",
    provider_email: "provider@example.com",
  });

  simulateCommitFailure = true;

  await assert.rejects(
    cancelReservationService(105, 65),
    /Simulated COMMIT failure/
  );

  assert.ok(
    operationLog.includes("COMMIT"),
    "Il COMMIT deve essere stato tentato"
  );

  assert.equal(
    sentEmails.length,
    0,
    "Non devono essere inviate email"
  );

  assert.ok(
    operationLog.includes("ROLLBACK"),
    "Il backend deve tentare ROLLBACK"
  );
});
// TEST 8
test("Blocca cancellazioni nelle ultime 24 ore", async () => {
  resetTest({
    id: 106,
    customer_id: 65,
    status: "confirmed",
    slot_id: 16,
    slot_date: "2027-01-15",
    start_time: "09:00",
    service_title: "Servizio di prova",
    customer_email: "cliente@example.com",
    provider_email: "provider@example.com",
  });

  simulateLateCancellation = true;

  try {
    await assert.rejects(
      cancelReservationService(106, 65),
      /CANCELLATION_TOO_LATE/
    );

    assert.ok(
      operationLog.includes("ROLLBACK"),
      "Deve eseguire ROLLBACK"
    );

    verifyNoChanges();
  } finally {
    simulateLateCancellation = false;
  }
});