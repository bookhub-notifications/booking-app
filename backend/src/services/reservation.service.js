import { pool } from "../config/db.js";
import { sendMail } from "../config/email.js";
export const createReservationInTransaction = async (
  db,
  {
    customer_id,
    listing_id,
    slot_id,
    payment_status = "pending",
    coupon_code = null,
    discount_percent = 0,
    payment_order_id = null,
  }
) => {
  if (payment_status !== "completed") {
    throw new Error(
      "Payment must be completed before reservation confirmation"
    );
  }

 const listing = await db.query(
      `
      SELECT
  s.id,
  s.provider_id,
  s.approved,
  p.status AS provider_status
FROM services s
      JOIN providers p
        ON p.id = s.provider_id
      WHERE s.id = $1
      FOR UPDATE
      `,
      [listing_id]
    );

    if (!listing.rows.length) {
      throw new Error("Listing not found");
    }

    if (
  !listing.rows[0].approved ||
  listing.rows[0].provider_status !== "approved"
) {
  throw new Error(
    "Provider or listing is not approved"
  );
}


     const slot = await db.query(
  `
  SELECT
    id,
    provider_id,
    service_id,
    status,
    slot_date,
    start_time
  FROM availability_slots
  WHERE id = $1
  FOR UPDATE
  `,
  [slot_id]
);
    if (!slot.rows.length) {
      throw new Error("Slot not found");
    }
const timeCheck = await db.query(
  `
  SELECT (
    ($1::date + $2::time) <=
    (NOW() AT TIME ZONE 'Europe/Rome')
  ) AS is_past
  `,
  [
    slot.rows[0].slot_date,
    slot.rows[0].start_time,
  ]
);

if (timeCheck.rows[0].is_past) {
  throw new Error("SLOT_IN_PAST");
}
    if (
      slot.rows[0].status !== "available"
    ) {
      throw new Error(
        "Slot is already booked"
      );
    }

    if (
      Number(slot.rows[0].service_id) !==
      Number(listing_id)
    ) {
      throw new Error(
        "Slot does not belong to listing"
      );
    }

    await db.query(
      `
      UPDATE availability_slots
      SET status = 'booked'
      WHERE id = $1
      `,
      [slot_id]
    );
const result = await db.query(
  `
  INSERT INTO reservations (
    customer_id,
    provider_id,
    listing_id,
    slot_id,
    status,
    coupon_code,
    discount_percent,
    payment_order_id
  )
  VALUES (
    $1,
    $2,
    $3,
    $4,
    'confirmed',
    $5,
    $6,
    $7
  )
  RETURNING *
  `,
  [
    customer_id,
    listing.rows[0].provider_id,
    listing_id,
    slot_id,
    coupon_code,
    discount_percent,
    payment_order_id,
  ]
);


const providerUser = await db.query(
  `
  SELECT user_id
  FROM providers
  WHERE id = $1
  `,
  [listing.rows[0].provider_id]
);
  console.log(
  "NOTIFICA PROVIDER:",
  providerUser.rows[0]
);
await db.query(
  `
  INSERT INTO notifications (
    user_id,
    title,
    message,
    is_read
  )
  VALUES (
    $1,
    $2,
    $3,
    false
  )
  `,
  [
    providerUser.rows[0].user_id,
    "Nuova prenotazione",
    "Hai ricevuto una nuova prenotazione.",
  ]
);
console.log(
  "NOTIFICA CREATA ✅"
);
return result.rows[0];

};


export const createReservationService = async ({
  customer_id,
  listing_id,
  slot_id,
  payment_status = "pending",
  coupon_code = null,
  discount_percent = 0,
  payment_order_id = null,
}) => {
  if (payment_status !== "completed") {
    throw new Error(
      "Payment must be completed before reservation confirmation"
    );
  }

  const db = await pool.connect();

  try {
    await db.query("BEGIN");

    const reservation = await createReservationInTransaction(
  db,
  {
    customer_id,
    listing_id,
    slot_id,
    payment_status,
    coupon_code,
    discount_percent,
    payment_order_id,
  }
);
await db.query("COMMIT");

    return reservation;
  } catch (error) {
    await db
      .query("ROLLBACK")
      .catch(() => null);

    throw error;
  } finally {
    db.release();
  }
};

export const cancelReservationService = async (
  reservation_id,
  customer_id
) => {
  const db = await pool.connect();
let transactionCommitted = false;
  try {
    await db.query("BEGIN");

    const reservation = await db.query(
  `
  SELECT
  r.id,
  r.customer_id,
  r.slot_id,
  r.status,
  r.provider_id,
sl.slot_date,
sl.start_time,
s.title AS service_title,
u.email AS customer_email,
p.email AS provider_email
  FROM reservations r
  JOIN users u
    ON u.id = r.customer_id
  JOIN providers p
    ON p.id = r.provider_id
  JOIN services s
  ON s.id = r.listing_id
JOIN availability_slots sl
  ON sl.id = r.slot_id
WHERE r.id = $1
  FOR UPDATE
  `,
  [reservation_id]
);

    if (!reservation.rows.length) {
      throw new Error(
        "Reservation not found"
      );
    }
if (
  Number(reservation.rows[0].customer_id) !==
  Number(customer_id)
) {
  throw new Error(
    "Non sei autorizzato ad annullare questa prenotazione"
  );
}
    const currentStatus = reservation.rows[0].status;

if (currentStatus !== "confirmed") {
  throw new Error(
    "Only confirmed reservations can be cancelled"
  );
}
  const cancellationCheck = await db.query(
  `
  SELECT (
    (($1::date + $2::time)
      AT TIME ZONE 'Europe/Rome')
    < NOW() + INTERVAL '24 hours'
  ) AS too_late
  `,
  [
    reservation.rows[0].slot_date,
    reservation.rows[0].start_time,
  ]
);

if (cancellationCheck.rows[0].too_late) {
  throw new Error(
    "CANCELLATION_TOO_LATE"
  );
}
await db.query(
      `
      UPDATE reservations
      SET status = 'cancelled'
      WHERE id = $1
      `,
      [reservation_id]
    );

    await db.query(
      `
      UPDATE availability_slots
      SET status = 'available'
      WHERE id = $1
      `,
      [reservation.rows[0].slot_id]
    );
await db.query("COMMIT");
    transactionCommitted = true;
try {
  await sendMail({
    to: reservation.rows[0].customer_email,
    subject: "Prenotazione annullata",
    html: `
      <h2>❌ Prenotazione annullata</h2>

      <p>
        La tua prenotazione per il servizio
        <strong>
          ${reservation.rows[0].service_title}
        </strong>
        è stata annullata con successo.
      </p>
    `,
  });

  await sendMail({
    to: reservation.rows[0].provider_email,
    subject:
      "Prenotazione annullata dal cliente",
    html: `
      <h2>❌ Prenotazione annullata</h2>

      <p>
        Un cliente ha annullato una prenotazione
        per il servizio
        <strong>
          ${reservation.rows[0].service_title}
        </strong>.
      </p>
    `,
  });

  console.log(
    "EMAIL CANCELLAZIONE INVIATE ✅"
  );
} catch (mailError) {
  console.error(
    "CANCEL EMAIL ERROR:",
    mailError
  );
}
      return {
      success: true,
      message:
        "Reservation cancelled successfully",
    };

  } catch (error) {
    if (!transactionCommitted) {
      await db.query("ROLLBACK");
    }

    throw error;

  } finally {
    db.release();
  }
};
export const getMyReservationsService =
  async (customerId) => {
    const result = await pool.query(
      `
      SELECT
        r.id,
        r.status,
        s.title AS service_title,
        p.name AS provider_name,
        sl.slot_date,
        sl.start_time,
        sl.end_time,
        r.provider_id,
        (
         r.status = 'confirmed'
         AND (
       (sl.slot_date + sl.start_time)
       AT TIME ZONE 'Europe/Rome'
       ) >= NOW() + INTERVAL '24 hours'
          ) AS can_cancel
        FROM reservations r
       JOIN services s
        ON s.id = r.listing_id
      JOIN providers p
        ON p.id = r.provider_id
      JOIN availability_slots sl
        ON sl.id = r.slot_id
      WHERE r.customer_id = $1
      ORDER BY sl.slot_date DESC
      `,
      [customerId]
    );

    return result.rows;
  };

