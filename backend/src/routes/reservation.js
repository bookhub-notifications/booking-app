import express from "express";

import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/roles.js";
import {
  createReservation,
  cancelReservation,
  getMyReservations,
} from "../controllers/reservation.controller.js";

const router = express.Router();

// Creazione diretta disabilitata:
// le prenotazioni pagate devono passare
// attraverso la verifica del pagamento.
router.post(
  "/create",
  (req, res) => {
    return res.status(403).json({
      success: false,
      error: "DIRECT_RESERVATION_DISABLED",
      message:
        "La prenotazione deve essere completata tramite il pagamento verificato.",
    });
  }
);

router.post(
  "/cancel/:id",
  auth,
  requireRole("customer"),
  cancelReservation
);

router.get(
  "/my",
  auth,
  getMyReservations
);

export default router;