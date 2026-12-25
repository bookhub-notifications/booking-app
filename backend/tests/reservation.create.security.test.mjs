import { test, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";

let createCalls = 0;

// Simuliamo il controller delle prenotazioni
mock.module(
  new URL(
    "../src/controllers/reservation.controller.js",
    import.meta.url
  ).href,
  {
    exports: {
      createReservation: (req, res) => {
        createCalls++;

        return res.status(201).json({
          success: true,
          reservationId: 100,
        });
      },

      cancelReservation: (req, res) => {
        return res.sendStatus(200);
      },

      getMyReservations: (req, res) => {
        return res.json([]);
      },
    },
  }
);

// Importiamo la route dopo aver configurato il mock
const { default: reservationRoutes } =
  await import("../src/routes/reservation.js");

const app = express();

app.use(express.json());
app.use("/api/reservations", reservationRoutes);

test(
  "Blocca la creazione diretta di prenotazioni senza pagamento verificato",
  async () => {
    createCalls = 0;

    const response = await request(app)
      .post("/api/reservations/create")
      .send({
        customer_id: 5,
        listing_id: 1,
        slot_id: 10,
        payment_status: "completed",
      });

    assert.equal(response.status, 403);

    assert.equal(
      createCalls,
      0,
      "Il controller non deve creare prenotazioni"
    );
  }
);