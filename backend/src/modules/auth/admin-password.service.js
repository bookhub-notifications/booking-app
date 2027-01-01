import bcrypt from "bcrypt";
import crypto from "crypto";

import { sendMail } from "../../config/email.js";

import {
  findAdminByEmail,
  saveAdminResetToken,
  updateAdminPasswordWithToken,
} from "./admin-password.repository.js";

const SALT_ROUNDS = 12;
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000;

const FRONTEND_URL =
  "https://booking-app-sigma-two.vercel.app";

export async function requestAdminPasswordReset(email) {
  if (typeof email !== "string" || !email.trim()) {
    throw new Error("INVALID_RESET_REQUEST");
  }

  const admin = await findAdminByEmail(
    email.trim()
  );

  // Non rivelare se l'account Admin esiste.
  if (!admin) {
    return { success: true };
  }

  // Genera un token casuale crittograficamente sicuro.
  const token = crypto.randomBytes(32).toString("hex");

  // Memorizza soltanto l'hash del token.
  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const expires = new Date(
    Date.now() + RESET_TOKEN_EXPIRY_MS
  );

  await saveAdminResetToken(
    admin.id,
    tokenHash,
    expires
  );

  const resetUrl =
    `${FRONTEND_URL}/admin/reset-password?token=${token}`;

  await sendMail({
    to: admin.email,
    subject: "Recupero password Admin - BookHub",
    html: `
      <h2>Recupero password amministratore</h2>

      <p>
        È stata richiesta la reimpostazione della password
        del tuo account amministratore BookHub.
      </p>

      <p>
        <a href="${resetUrl}">
          Reimposta la password Admin
        </a>
      </p>

      <p>Il collegamento scade tra 1 ora.</p>

      <p>
        Se non hai richiesto questa operazione,
        puoi ignorare questa email.
      </p>
    `,
  });

  return { success: true };
}

export async function resetAdminPassword(
  token,
  newPassword
) {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token) ||
    typeof newPassword !== "string" ||
    newPassword.length < 8
  ) {
    throw new Error("INVALID_RESET_REQUEST");
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const passwordHash = await bcrypt.hash(
    newPassword,
    SALT_ROUNDS
  );

  const updatedAdmin =
    await updateAdminPasswordWithToken(
      tokenHash,
      passwordHash
    );

  if (!updatedAdmin) {
    throw new Error("INVALID_RESET_TOKEN");
  }

  return { success: true };
}
