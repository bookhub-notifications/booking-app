import { pool } from "../../config/db.js";

export async function findAdminByEmail(email) {
  const { rows } = await pool.query(
    `
    SELECT id, email
    FROM admin_users
    WHERE email = $1
    `,
    [email]
  );

  return rows[0] || null;
}

export async function saveAdminResetToken(
  adminId,
  tokenHash,
  expires
) {
  await pool.query(
    `
    UPDATE admin_users
    SET
      reset_token = $1,
      reset_token_expires = $2
    WHERE id = $3
    `,
    [tokenHash, expires, adminId]
  );
}

export async function updateAdminPasswordWithToken(
  tokenHash,
  passwordHash
) {
  const { rows } = await pool.query(
    `
    UPDATE admin_users
    SET
      password_hash = $1,
      reset_token = NULL,
      reset_token_expires = NULL
    WHERE reset_token = $2
      AND reset_token_expires > NOW()
    RETURNING id
    `,
    [passwordHash, tokenHash]
  );

  return rows[0] || null;
}
