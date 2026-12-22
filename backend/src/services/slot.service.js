import { pool } from "../config/db.js";

export const createSlotService = async ({
  provider_id,
  service_id,
  date,
  start_time,
  end_time,
}) => {
   const isValidTime = (time) => {
  return (
    typeof time === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time)
  );
};

if (
  !isValidTime(start_time) ||
  !isValidTime(end_time)
) {
  throw new Error("INVALID_SLOT_TIME");
}

const toSeconds = (time) => {
  const [hours, minutes, seconds = 0] =
    time.split(":").map(Number);

  return hours * 3600 + minutes * 60 + seconds;
};

if (toSeconds(start_time) >= toSeconds(end_time)) {
  throw new Error("INVALID_SLOT_TIME");
}
  const timeCheck = await pool.query(
  `
  SELECT (
    ($1::date + $2::time) <=
    (NOW() AT TIME ZONE 'Europe/Rome')
  ) AS is_past
  `,
  [date, start_time]
);

if (timeCheck.rows[0].is_past) {
  throw new Error("SLOT_IN_PAST");
}
const overlapping =
    await pool.query(
      `
      SELECT id
      FROM availability_slots
      WHERE provider_id = $1
      AND slot_date = $2
      AND (
        start_time < $4
        AND end_time > $3
      )
      LIMIT 1
      `,
      [
        provider_id,
        date,
        start_time,
        end_time,
      ]
    );

  if (
    overlapping.rows.length > 0
  ) {
    throw new Error(
      "OVERLAPPING_SLOT"
    );
  }

  const result = await pool.query(
    `
    INSERT INTO availability_slots (
      provider_id,
      service_id,
      slot_date,
      start_time,
      end_time,
      status
    )
    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      'available'
    )
    RETURNING *
    `,
    [
      provider_id,
      service_id,
      date,
      start_time,
      end_time,
    ]
  );

  return result.rows[0];
};

export const getMySlotsService = async (
  provider_id
) => {
  const result = await pool.query(
    `
    
    SELECT
  s.id,
  s.provider_id,
  s.service_id,
  s.slot_date,
  s.start_time,
  s.end_time,

  r.id AS reservation_id,

  CASE
    WHEN r.id IS NOT NULL
    THEN 'booked'
    ELSE 'available'
  END AS status,

  sv.title AS service_title

FROM availability_slots s
JOIN services sv
  ON sv.id = s.service_id
LEFT JOIN reservations r
  ON r.slot_id = s.id
  AND r.status = 'confirmed'
WHERE s.provider_id = $1
ORDER BY
  s.slot_date,
  s.start_time
    `,
    [provider_id]
  );

  return result.rows;
};
export const deleteSlotService = async (
  slot_id,
  provider_id
) => {
  const reservations =
    await pool.query(
      `
      SELECT id
      FROM reservations
      WHERE slot_id = $1
      LIMIT 1
      `,
      [slot_id]
    );

  if (
    reservations.rows.length > 0
  ) {
    throw new Error(
      "SLOT_HAS_HISTORY"
    );
  }

  const result = await pool.query(
    `
    DELETE FROM availability_slots
    WHERE id = $1
    AND provider_id = $2
    RETURNING *
    `,
    [slot_id, provider_id]
  );

  return result.rows[0];
};

