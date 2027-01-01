import { rateLimit } from "express-rate-limit";

// Limita le richieste di recupero password Admin.
export const adminPasswordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    error: "Troppe richieste. Riprova più tardi.",
  },
});