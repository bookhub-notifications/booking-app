import express from "express";
import { pool } from "../config/db.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import verifyAdminToken from "../middleware/verifyAdminToken.js";
import { JWT_SECRET } from "../config/env.js";
import { sendMail } from "../config/email.js";
import {
  requestAdminPasswordReset,
  resetAdminPassword,
} from "../modules/auth/admin-password.service.js";
import {
  adminPasswordResetLimiter,
} from "../middleware/adminPasswordResetLimiter.js";
const router = express.Router();

/*
=================================================
PUBLIC TEST ROUTE
=================================================
*/

router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Admin router works",
  });
});

/*
=================================================
ADMIN LOGIN
=================================================
*/

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      `
      SELECT
        id,
        email,
        password_hash
      FROM admin_users
      WHERE email = $1
      `,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: "Email not found",
      });
    }

  const admin = result.rows[0];

const passwordMatch = await bcrypt.compare(
  password,
  admin.password_hash
);
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        error: "Wrong password",
      });
    }

    const token = jwt.sign(
      {
        adminId: admin.id,
        email: admin.email,
        isAdmin: true,
      },
      JWT_SECRET,
      {
        expiresIn: "8h",
      }
    );

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=================================================
ADMIN PASSWORD RESET
=================================================
*/

router.post("/auth/forgot-password", adminPasswordResetLimiter, async (req, res) => {
  try {
    await requestAdminPasswordReset(req.body?.email);

    return res.json({
      success: true,
      message: "Se l'account esiste, riceverai un link di recupero.",
    });
  } catch (error) {
    if (error.message === "INVALID_RESET_REQUEST") {
      return res.status(400).json({
        success: false,
        error: "Richiesta non valida",
      });
    }

    console.error("Admin password reset request failed");

    return res.status(500).json({
      success: false,
      error: "Impossibile elaborare la richiesta",
    });
  }
});

router.post("/auth/reset-password", adminPasswordResetLimiter, async (req, res) => {
  try {
    await resetAdminPassword(
      req.body?.token,
      req.body?.newPassword
    );

    return res.json({
      success: true,
      message: "Password aggiornata con successo",
    });
  } catch (error) {
    if (error.message === "INVALID_RESET_REQUEST") {
      return res.status(400).json({
        success: false,
        error: "Richiesta non valida",
      });
    }

    if (error.message === "INVALID_RESET_TOKEN") {
      return res.status(400).json({
        success: false,
        error: "Link di recupero non valido o scaduto",
      });
    }

    console.error("Admin password update failed");

    return res.status(500).json({
      success: false,
      error: "Impossibile aggiornare la password",
    });
  }
});
router.use(verifyAdminToken);

/*
=================================================
DASHBOARD
=================================================
*/

router.get("/dashboard", (req, res) => {
  res.json({
    success: true,
    admin: req.admin,
  });
});

/*
=================================================
PROFILE
=================================================
*/

router.get("/profile", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT id, email
      FROM admin_users
      WHERE id = $1
      `,
      [req.admin.adminId]
    );

    res.json({
      success: true,
      admin: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
PENDING PROVIDERS
=================================================
*/

router.get("/providers/pending", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM providers
      WHERE approved = false
      ORDER BY id ASC
    `);

    res.json({
      success: true,
      providers: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
APPROVE PROVIDER
=================================================
*/

router.put("/providers/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
    UPDATE providers
SET
  approved = true,
  status = 'approved'
WHERE id = $1
RETURNING *
      `,
      [id]
    );

    res.json({
      success: true,
      provider: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
REJECT PROVIDER
=================================================
*/

router.put("/providers/:id/reject", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `
      DELETE FROM providers
      WHERE id = $1
      `,
      [id]
    );

    res.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
PENDING SERVICES
=================================================
*/

router.get("/services/pending", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM services
      WHERE approved = false
      ORDER BY id ASC
    `);

    res.json({
      success: true,
      services: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
APPROVE SERVICE
=================================================
*/
router.put("/services/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      UPDATE services
      SET approved = true
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    const service = result.rows[0];

    if (service) {
      const providerResult = await pool.query(
        `
        SELECT user_id
        FROM providers
        WHERE id = $1
        `,
        [service.provider_id]
      );

      if (providerResult.rows.length > 0) {
        await pool.query(
          `
          INSERT INTO notifications (
            user_id,
            title,
            message
          )
          VALUES ($1, $2, $3)
          `,
          [
            providerResult.rows[0].user_id,
            "Servizio approvato",
            `Il tuo servizio "${service.title}" è stato approvato.`,
          ]
        );
      }
    }

    res.json({
      success: true,
      service,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
REJECT SERVICE
=================================================
*/

router.put("/services/:id/reject", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `
      DELETE FROM services
      WHERE id = $1
      `,
      [id]
    );

    res.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=================================================
ADMIN STATS
=================================================
*/

router.get("/stats", async (req, res) => {
  try {
    const users = await pool.query(
      `SELECT COUNT(*) FROM users`
    );

    const providers = await pool.query(
      `SELECT COUNT(*) FROM providers`
    );

    const services = await pool.query(
      `SELECT COUNT(*) FROM services`
    );

    const reservations =
      await pool.query(
        `SELECT COUNT(*) FROM reservations`
      );

    const cancelledReservations =
      await pool.query(
        `
        SELECT COUNT(*)
        FROM reservations
        WHERE status = 'cancelled'
        `
      );

    const reviews =
      await pool.query(
        `SELECT COUNT(*) FROM reviews`
      );

    const revenue =
      await pool.query(
        `
        SELECT COALESCE(
          SUM(s.price),
          0
        ) AS revenue
        FROM reservations r
        JOIN services s
          ON s.id = r.listing_id
        WHERE r.status = 'confirmed'
        `
      );
const currentRevenue =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(s.price),
        0
      ) AS total
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
      NOW() - INTERVAL '30 days'
  `);

const previousRevenue =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(s.price),
        0
      ) AS total
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '60 days'
      AND r.created_at <
          NOW() - INTERVAL '30 days'
  `);
      const currentRevenueValue =
  Number(
    currentRevenue.rows[0].total
  );

const previousRevenueValue =
  Number(
    previousRevenue.rows[0].total
  );

const revenueGrowth =
  previousRevenueValue > 0
    ? (
        ((currentRevenueValue -
          previousRevenueValue) /
          previousRevenueValue) *
        100
      ).toFixed(1)
    : 0;
  const currentBookings =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '30 days'
  `);

const previousBookings =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '60 days'
      AND created_at <
          NOW() - INTERVAL '30 days'
  `);

const currentBookingsValue =
  Number(
    currentBookings.rows[0].total
  );

const previousBookingsValue =
  Number(
    previousBookings.rows[0].total
  );

const bookingGrowth =
  previousBookingsValue > 0
    ? (
        ((currentBookingsValue -
          previousBookingsValue) /
          previousBookingsValue) *
        100
      ).toFixed(1)
    : 0;
    const couponsUsed =
  await pool.query(`
    SELECT COUNT(*) AS total
    FROM reservations
    WHERE coupon_code IS NOT NULL
  `);
    const totalEmailsSent =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(recipients_count),
        0
      ) AS total
    FROM coupon_campaigns
  `);
  const revenue7Days =
  await pool.query(`
    SELECT COALESCE(
      SUM(s.price),
      0
    ) AS revenue
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
      NOW() - INTERVAL '7 days'
  `);
 const revenue30Days =
  await pool.query(`
    SELECT COALESCE(
      SUM(s.price),
      0
    ) AS revenue
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
      NOW() - INTERVAL '30 days'
  `);
  const topCoupon =
  await pool.query(`
    SELECT
      coupon_code,
      COUNT(*) AS utilizzi
    FROM reservations
    WHERE coupon_code IS NOT NULL
    GROUP BY coupon_code
    ORDER BY utilizzi DESC
    LIMIT 1
  `);
  const approvedProviders =
      await pool.query(
        `
        SELECT COUNT(*)
        FROM providers
        WHERE approved = true
        `
      );
const topProviders =
  await pool.query(`
    SELECT
      p.name,
      COUNT(r.id) AS bookings
    FROM providers p
    LEFT JOIN reservations r
      ON r.provider_id = p.id
    GROUP BY p.id, p.name
    ORDER BY bookings DESC
    LIMIT 5
  `);
     const topCustomers =
  await pool.query(`
    SELECT
      u.email,
      COUNT(r.id) AS bookings
    FROM users u
    LEFT JOIN reservations r
      ON r.customer_id = u.id
    GROUP BY u.id, u.email
    ORDER BY bookings DESC
    LIMIT 5
    `); 
  const topServices =
  await pool.query(`
    SELECT
      s.title,
      COUNT(r.id) AS bookings
    FROM services s
    LEFT JOIN reservations r
      ON r.listing_id = s.id
    GROUP BY s.id, s.title
    ORDER BY bookings DESC
    LIMIT 5
  `);
   const revenuePerProvider =
  await pool.query(`
    SELECT
      p.name,
      COALESCE(
        SUM(s.price),
        0
      ) AS revenue
    FROM providers p
    LEFT JOIN reservations r
      ON r.provider_id = p.id
      AND r.status = 'confirmed'
    LEFT JOIN services s
      ON s.id = r.listing_id
    GROUP BY p.id, p.name
    ORDER BY revenue DESC
    LIMIT 5
  `); 
  const topRatedProviders =
  await pool.query(`
    SELECT
      p.name,
      ROUND(
        COALESCE(
          AVG(r.rating),
          0
        )::numeric,
        1
      ) AS rating
    FROM providers p
    LEFT JOIN reviews r
      ON r.provider_id = p.id
    GROUP BY p.id, p.name
    ORDER BY rating DESC
    LIMIT 5
  `);
  const bookingTrend =
  await pool.query(`
    SELECT
      TO_CHAR(
        DATE_TRUNC('day', created_at),
        'DD Mon'
      ) AS day,
      COUNT(*) AS bookings
    FROM reservations
    WHERE created_at >=
      NOW() - INTERVAL '30 days'
    GROUP BY
      DATE_TRUNC('day', created_at)
    ORDER BY
      DATE_TRUNC('day', created_at)
  `);
  const revenueTrend =
  await pool.query(`
    SELECT
      TO_CHAR(
        DATE_TRUNC('day', r.created_at),
        'DD Mon'
      ) AS day,

      COALESCE(
        SUM(s.price),
        0
      ) AS revenue

    FROM reservations r

    JOIN services s
      ON s.id = r.listing_id

    WHERE
      r.status = 'confirmed'
      AND r.created_at >=
        NOW() - INTERVAL '30 days'

    GROUP BY
      DATE_TRUNC('day', r.created_at)

    ORDER BY
      DATE_TRUNC('day', r.created_at)
  `);
  const newUsers = {
  rows: [{ count: 0 }],
};
const newProviders = {
  rows: [{ count: 0 }],
};

const newReviews =
  await pool.query(`
    SELECT COUNT(*) AS count
    FROM reviews
    WHERE created_at >=
      NOW() - INTERVAL '30 days'
  `);
 const monthlyRevenue =
  await pool.query(`
    WITH months AS (
      SELECT
        generate_series(
          DATE_TRUNC('month', NOW()) - INTERVAL '11 months',
          DATE_TRUNC('month', NOW()),
          INTERVAL '1 month'
        ) AS month_date
    )

    SELECT
      TO_CHAR(
        months.month_date,
        'Mon'
      ) AS month,

      COALESCE(
        SUM(s.price),
        0
      ) AS revenue

    FROM months

    LEFT JOIN reservations r
      ON DATE_TRUNC(
           'month',
           r.created_at
         ) = months.month_date
      AND r.status = 'confirmed'

    LEFT JOIN services s
      ON s.id = r.listing_id

    GROUP BY
      months.month_date

    ORDER BY
      months.month_date
  `);
    res.json({
      success: true,
      stats: {
        users: Number(
          users.rows[0].count
        ),

        providers: Number(
          providers.rows[0].count
        ),
topProviders:
  topProviders.rows,
      topCustomers:
  topCustomers.rows,  
  topServices:
  topServices.rows,
  revenuePerProvider:
  revenuePerProvider.rows,
  topRatedProviders:
  topRatedProviders.rows,
  approvedProviders:
          Number(
            approvedProviders
              .rows[0].count
          ),

        services: Number(
          services.rows[0].count
        ),

        reservations:
          Number(
            reservations
              .rows[0].count
          ),

        cancelledReservations:
          Number(
            cancelledReservations
              .rows[0].count
          ),

        reviews: Number(
          reviews.rows[0].count
        ),
couponsUsed: Number(
  couponsUsed.rows[0].total
),
totalEmailsSent: Number(
  totalEmailsSent.rows[0].total
),  
topCoupon:
  topCoupon.rows[0] || null, 
revenue7Days: Number(
  revenue7Days.rows[0].revenue
),  
revenue30Days: Number(
  revenue30Days.rows[0].revenue
),
newUsers: Number(
  newUsers.rows[0].count
),

newProviders: Number(
  newProviders.rows[0].count
),

newReviews: Number(
  newReviews.rows[0].count
),
        revenue: Number(
  revenue.rows[0].revenue
),
bookingTrend:
  bookingTrend.rows,
revenueTrend:
  revenueTrend.rows,
monthlyRevenue:
  monthlyRevenue.rows,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
router.get("/reservations", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        r.id,
        r.status,
        r.created_at,

        u.email AS customer_name,

        p.name AS provider_name,

        s.title AS service_name,
        s.price,

        CASE
          WHEN r.status = 'confirmed'
          THEN 'paid'
          ELSE 'refunded'
        END AS payment_status

      FROM reservations r

      JOIN users u
        ON u.id = r.customer_id

      JOIN providers p
        ON p.id = r.provider_id

      JOIN services s
        ON s.id = r.listing_id

      ORDER BY r.created_at DESC
    `);

    res.json({
      success: true,
      reservations: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=================================================
ADMIN USERS
=================================================
*/

router.get("/users", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
  id,
  email,
  role,
  is_active
FROM users
ORDER BY id DESC
    `);

    res.json({
      success: true,
      users: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=====================================
USER DETAILS
=====================================
*/

router.get("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        id,
        name,
        email,
        role,
        is_active,
        reset_token,
        reset_token_expires
      FROM users
      WHERE id = $1
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=====================================
CHANGE USER ROLE
=====================================
*/

router.patch("/users/:id/role", async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const allowedRoles = [
      "customer",
      "provider",
      "admin",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: "Invalid role",
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET role = $1
      WHERE id = $2
      RETURNING id, email, role
      `,
      [role, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=====================================
SUSPEND USER
=====================================
*/

router.patch("/users/:id/suspend", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      UPDATE users
      SET is_active = false
      WHERE id = $1
      RETURNING id, email, role, is_active
      `,
      [id]
    );

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

/*
=====================================
REACTIVATE USER
=====================================
*/

router.patch("/users/:id/reactivate", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      UPDATE users
      SET is_active = true
      WHERE id = $1
      RETURNING id, email, role, is_active
      `,
      [id]
    );

    res.json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=====================================
DELETE USER
=====================================
*/

router.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const userResult = await pool.query(
      `
      SELECT id, email, role
      FROM users
      WHERE id = $1
      `,
      [id]
    );

    if (!userResult.rows.length) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const user = userResult.rows[0];

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        error: "Cannot delete admin users",
      });
    }

    await pool.query(
      `
      DELETE FROM users
      WHERE id = $1
      `,
      [id]
    );

    res.json({
      success: true,
      message: "User deleted",
    });
  } catch (error) {
  console.error(error);

  if (error.code === "23503") {
    return res.status(400).json({
      success: false,
      error:
        "Non puoi eliminare un utente che ha prenotazioni associate",
    });
  }

 res.status(500).json({
  success: false,
  error: "Internal server error",
});
}
});

/*
=====================================
ADMIN REVIEWS
=====================================
*/

router.get("/reviews", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        reservation_id,
        customer_id,
        provider_id,
        rating,
        comment,
        created_at
      FROM reviews
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      reviews: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=====================================
DELETE REVIEW
=====================================
*/

router.delete("/reviews/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM reviews
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        error: "Review not found",
      });
    }

    res.json({
      success: true,
      message: "Review deleted",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});
/*
=================================================
COUPONS
=================================================
*/

router.get("/coupons", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        code,
        discount_percent,
        active,
        expires_at,
        created_at
      FROM coupons
      ORDER BY id DESC
    `);

    res.json({
      success: true,
      coupons: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Errore caricamento coupon",
    });
  }
});
router.post("/coupons", async (req, res) => {
  try {
   const {
  code,
  discount_percent,
  expires_at,
} = req.body;

    const result = await pool.query(
      `
      INSERT INTO coupons (
  code,
  discount_percent,
  active,
  expires_at
)
VALUES (
  $1,
  $2,
  true,
  $3
)
    RETURNING *
    `,
    [
  code.toUpperCase(),
  discount_percent,
  expires_at || null,
]
    );

    res.json({
      success: true,
      coupon: result.rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Errore creazione coupon",
    });
  }
});
/*
=================================================
DELETE COUPON
=================================================
*/

router.delete("/coupons/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `
      DELETE FROM coupons
      WHERE id = $1
      `,
      [id]
    );

    res.json({
      success: true,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: "Errore eliminazione coupon",
    });
  }
});
/*
=================================================
TOGGLE COUPON
=================================================
*/

router.patch(
  "/coupons/:id/toggle",
  async (req, res) => {
    try {
      const { id } = req.params;

      const result = await pool.query(
        `
        UPDATE coupons
        SET active = NOT active
        WHERE id = $1
        RETURNING *
        `,
        [id]
      );

      res.json({
        success: true,
        coupon: result.rows[0],
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
        error: "Errore aggiornamento coupon",
      });
    }
  }
);
/*
=================================================
COUPON STATISTICS
=================================================
*/

router.get(
  "/coupon-stats",
  async (req, res) => {
    try {
      const result =
        await pool.query(`
          SELECT
  coupon_code,
  MAX(discount_percent) AS sconto,
  COUNT(*) AS utilizzi
FROM reservations
WHERE coupon_code IS NOT NULL
GROUP BY coupon_code
ORDER BY utilizzi DESC
        `);

      res.json({
        success: true,
        stats: result.rows,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
        error:
          "Errore statistiche coupon",
      });
    }
  }
);
router.get(
  "/dashboard-stats",
  async (req, res) => {
    try {
      const revenue =
        await pool.query(`
          SELECT
            COALESCE(
              SUM(amount),
              0
            ) AS total_revenue
          FROM payment_orders
          WHERE status = 'COMPLETED'
        `);

      const reservations =
        await pool.query(`
          SELECT COUNT(*) AS total
          FROM reservations
        `);

      const coupons =
        await pool.query(`
          SELECT COUNT(*) AS total
          FROM reservations
          WHERE coupon_code IS NOT NULL
        `);

      const providers =
        await pool.query(`
          SELECT COUNT(*) AS total
          FROM providers
          WHERE status = 'approved'
        `);

      res.json({
        success: true,
        stats: {
          revenue:
            revenue.rows[0]
              .total_revenue,
          reservations:
            reservations.rows[0]
              .total,
          coupons:
            coupons.rows[0]
              .total,
          providers:
            providers.rows[0]
              .total,
        },
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
/*
=====================================
SEND COUPON EMAIL
=====================================
*/

router.post(
  "/send-coupon-email",
  async (req, res) => {
    try {
      const {
        couponCode,
        discountPercent,
      } = req.body;
const users =
  await pool.query(`
    SELECT email
    FROM users
    WHERE is_active = true
      AND role = 'customer'
  `);

      for (const user of users.rows) {
        await sendMail({
          to: user.email,
          subject:
            "🎁 Hai ricevuto un coupon speciale!",

          html: `
            <h2>🎟 Nuovo Coupon Disponibile</h2>

            <p>
              Usa il coupon:
            </p>

            <h1>${couponCode}</h1>

            <p>
              Ottieni uno sconto del
              <strong>
                ${discountPercent}%
              </strong>
              sulla tua prossima prenotazione.
            </p>
          `,
        });
      }
await pool.query(
  `
    INSERT INTO coupon_campaigns (
      coupon_code,
      discount_percent,
      recipients_count
    )
    VALUES (
      $1,
      $2,
      $3
    )
  `,
  [
    couponCode,
    discountPercent,
    users.rows.length,
  ]
);
      res.json({
        success: true,
        sent: users.rows.length,
      });

    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
        error:
          "Errore invio coupon",
      });
    }
  }
);
router.get(
  "/coupon-campaigns",
  async (req, res) => {
    try {
      const result =
        await pool.query(`
          SELECT *
          FROM coupon_campaigns
          ORDER BY id DESC
        `);

      res.json({
        success: true,
        campaigns: result.rows,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
router.get(
  "/provider-analytics",
  async (req, res) => {
    try {
      const { period = "30d" } =
  req.query;

let interval = "30 days";

if (period === "7d") {
  interval = "7 days";
}

if (period === "90d") {
  interval = "90 days";
}

if (period === "12m") {
  interval = "12 months";
}
      const result =
        await pool.query(`
          SELECT
            p.id,
            p.name,

            COUNT(
              DISTINCT r.id
            ) AS bookings,

            COALESCE(
  SUM(
    CASE
      WHEN r.id IS NOT NULL
      THEN s.price
      ELSE 0
    END
  ),
  0
) AS revenue,

            COALESCE(
              AVG(rv.rating),
              0
            ) AS rating,

            COUNT(
              DISTINCT s.id
            ) AS services

          FROM providers p

          LEFT JOIN services s
            ON s.provider_id = p.id

          LEFT JOIN reservations r
  ON r.listing_id = s.id
  AND r.status = 'confirmed'
  AND r.created_at >=
      NOW() - INTERVAL '${interval}'
          LEFT JOIN reviews rv
            ON rv.provider_id = p.id

          GROUP BY
            p.id,
            p.name

          ORDER BY
            revenue DESC
        `);

      res.json({
        success: true,
        providers: result.rows,
      });

    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
router.get(
  "/customer-analytics",
  async (req, res) => {
    try {
     const { period = "30d" } =
  req.query;

let interval = "30 days";

if (period === "7d") {
  interval = "7 days";
}

if (period === "90d") {
  interval = "90 days";
}

if (period === "12m") {
  interval = "12 months";
} 
      const result =
        await pool.query(`
          SELECT
            u.id,
            u.email,

            COUNT(
              DISTINCT r.id
            ) AS bookings,

            COALESCE(
              SUM(
                CASE
                  WHEN r.id IS NOT NULL
                  THEN s.price
                  ELSE 0
                END
              ),
              0
            ) AS spent

          FROM users u

          LEFT JOIN reservations r
  ON r.customer_id = u.id
  AND r.status = 'confirmed'
  AND r.created_at >=
      NOW() - INTERVAL '${interval}'

          LEFT JOIN services s
            ON s.id = r.listing_id

          WHERE u.role = 'customer'

          GROUP BY
            u.id,
            u.email

          ORDER BY
            spent DESC
           `);

      res.json({
        success: true,
        customers: result.rows,
      });

    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
router.get(
  "/service-analytics",
  async (req, res) => {
    try {
      const topServices =
        await pool.query(`
          SELECT
            s.id,
            s.title,

            COUNT(r.id) AS bookings,

            COALESCE(
              SUM(s.price),
              0
            ) AS revenue

          FROM services s

          LEFT JOIN reservations r
            ON r.listing_id = s.id
            AND r.status = 'confirmed'

          GROUP BY
            s.id,
            s.title

          ORDER BY
            bookings DESC
        `);

      const totalServices =
        await pool.query(`
          SELECT COUNT(*) AS total
          FROM services
        `);

      const totalBookings =
        await pool.query(`
          SELECT COUNT(*) AS total
          FROM reservations
          WHERE status = 'confirmed'
        `);

      const totalRevenue =
        await pool.query(`
          SELECT
            COALESCE(
              SUM(s.price),
              0
            ) AS revenue
          FROM reservations r
          JOIN services s
            ON s.id = r.listing_id
          WHERE r.status = 'confirmed'
        `);

      res.json({
        success: true,

        totalServices:
          totalServices.rows[0].total,

        totalBookings:
          totalBookings.rows[0].total,

        totalRevenue:
          totalRevenue.rows[0].revenue,

        topServices:
          topServices.rows,
      });
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
/*
=====================================
GROWTH ANALYTICS
=====================================
*/
router.get(
  "/growth-analytics",
  async (req, res) => {
    try {
      const { period = "30d" } = req.query;

      const periods = {
        "7d": "7 days",
        "30d": "30 days",
        "90d": "90 days",
        "12m": "12 months",
      };

      const interval = periods[period];

      if (!interval) {
        return res.status(400).json({
          success: false,
          error: "Invalid period",
        });
      }

      // Revenue e prenotazioni
      const reservations = await pool.query(
        `
        SELECT
          COALESCE(
            SUM(s.price) FILTER (
              WHERE r.created_at >=
                NOW() - $1::interval
            ),
            0
          ) AS current_revenue,

          COALESCE(
            SUM(s.price) FILTER (
              WHERE r.created_at <
                NOW() - $1::interval
            ),
            0
          ) AS previous_revenue,

          COUNT(*) FILTER (
            WHERE r.created_at >=
              NOW() - $1::interval
          ) AS current_bookings,

          COUNT(*) FILTER (
            WHERE r.created_at <
              NOW() - $1::interval
          ) AS previous_bookings

        FROM reservations r

        JOIN services s
          ON s.id = r.listing_id

        WHERE r.status = 'confirmed'
          AND r.created_at >=
            NOW() - ($1::interval * 2)
          AND r.created_at < NOW()
        `,
        [interval]
      );

      // Nuovi clienti
      const customers = await pool.query(
        `
        SELECT
          COUNT(*) FILTER (
            WHERE created_at >=
              NOW() - $1::interval
          ) AS current,

          COUNT(*) FILTER (
            WHERE created_at <
              NOW() - $1::interval
          ) AS previous

        FROM users

        WHERE role = 'customer'
          AND created_at >=
            NOW() - ($1::interval * 2)
          AND created_at < NOW()
        `,
        [interval]
      );

      // Nuovi provider
      const providers = await pool.query(
        `
        SELECT
          COUNT(*) FILTER (
            WHERE created_at >=
              NOW() - $1::interval
          ) AS current,

          COUNT(*) FILTER (
            WHERE created_at <
              NOW() - $1::interval
          ) AS previous

        FROM providers

        WHERE created_at >=
          NOW() - ($1::interval * 2)
          AND created_at < NOW()
        `,
        [interval]
      );

      // Calcolo della crescita percentuale
      const calculateGrowth = (
        current,
        previous
      ) => {
        if (previous === 0) {
          return current > 0 ? "new" : 0;
        }

        return Number(
          (
            ((current - previous) / previous) *
            100
          ).toFixed(1)
        );
      };

      const buildMetric = (
        current,
        previous
      ) => {
        current = Number(current);
        previous = Number(previous);

        return {
          current,
          previous,
          growth: calculateGrowth(
            current,
            previous
          ),
        };
      };

      const reservationData =
        reservations.rows[0];

      const customerData =
        customers.rows[0];

      const providerData =
        providers.rows[0];
// =====================================
// REVENUE & BOOKING TREND
// =====================================

const bucketUnit =
  period === "12m" ? "month" : "day";

const bucketStep =
  period === "12m" ? "1 month" : "1 day";

const revenueBookingResult =
  await pool.query(
    `
    WITH buckets AS (
      SELECT
        generate_series(
          DATE_TRUNC(
            $1::text,
            NOW() - $3::interval
          ),
          DATE_TRUNC(
            $1::text,
            NOW()
          ),
          $2::interval
        ) AS bucket
    )

    SELECT
      TO_CHAR(
        b.bucket,
        CASE
          WHEN $1::text = 'month'
            THEN 'MM/YYYY'
          ELSE 'DD/MM'
        END
      ) AS day,

      COALESCE(
        SUM(s.price),
        0
      ) AS revenue,

      COUNT(s.id) AS bookings

    FROM buckets b

    LEFT JOIN reservations r
      ON DATE_TRUNC(
        $1::text,
        r.created_at
      ) = b.bucket
      AND r.status = 'confirmed'
      AND r.created_at >=
        NOW() - $3::interval
      AND r.created_at < NOW()

    LEFT JOIN services s
      ON s.id = r.listing_id

    GROUP BY b.bucket

    ORDER BY b.bucket
    `,
    [bucketUnit, bucketStep, interval]
  );

const revenueBookingTrend =
  revenueBookingResult.rows.map(
    (row) => ({
      day: row.day,
      revenue: Number(row.revenue),
      bookings: Number(row.bookings),
    })
  );
  // =====================================
// CUSTOMER & PROVIDER TREND
// =====================================

const customerProviderResult =
  await pool.query(
    `
    WITH buckets AS (
      SELECT
        generate_series(
          DATE_TRUNC(
            $1::text,
            LOCALTIMESTAMP - $3::interval
          ),
          DATE_TRUNC(
            $1::text,
            LOCALTIMESTAMP
          ),
          $2::interval
        ) AS bucket
    ),

    customer_counts AS (
      SELECT
        DATE_TRUNC(
          $1::text,
          created_at
        ) AS bucket,
        COUNT(*) AS customers

      FROM users

      WHERE role = 'customer'
        AND created_at >=
          NOW() - $3::interval
        AND created_at < NOW()

      GROUP BY 1
    ),

    provider_counts AS (
      SELECT
        DATE_TRUNC(
          $1::text,
          created_at
        ) AS bucket,
        COUNT(*) AS providers

      FROM providers

      WHERE created_at >=
        NOW() - $3::interval
        AND created_at < NOW()

      GROUP BY 1
    )

    SELECT
      TO_CHAR(
        b.bucket,
        CASE
          WHEN $1::text = 'month'
            THEN 'MM/YYYY'
          ELSE 'DD/MM'
        END
      ) AS day,

      COALESCE(
        c.customers,
        0
      ) AS customers,

      COALESCE(
        p.providers,
        0
      ) AS providers

    FROM buckets b

    LEFT JOIN customer_counts c
      ON c.bucket = b.bucket

    LEFT JOIN provider_counts p
      ON p.bucket = b.bucket

    ORDER BY b.bucket
    `,
    [bucketUnit, bucketStep, interval]
  );

const customerProviderTrend =
  customerProviderResult.rows.map(
    (row) => ({
      day: row.day,
      customers: Number(row.customers),
      providers: Number(row.providers),
    })
  );    
  res.json({
        success: true,
        period,
revenueBookingTrend,
customerProviderTrend,        
revenue: buildMetric(
          reservationData.current_revenue,
          reservationData.previous_revenue
        ),

        bookings: buildMetric(
          reservationData.current_bookings,
          reservationData.previous_bookings
        ),

        customers: buildMetric(
          customerData.current,
          customerData.previous
        ),

        providers: buildMetric(
          providerData.current,
          providerData.previous
        ),
      });
    } catch (error) {
      console.error(
        "Growth Analytics error:",
        error
      );

      res.status(500).json({
        success: false,
        error: "Internal server error",
      });
    }
  }
);
router.get(
  "/business-intelligence",
  async (req, res) => {
    try {
     const { period = "30d" } =
  req.query;

let interval = "30 days";

if (period === "7d") {
  interval = "7 days";
}

if (period === "90d") {
  interval = "90 days";
}

if (period === "12m") {
  interval = "12 months";
}
      const revenue =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(s.price),
        0
      ) AS total
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '${interval}'
  `);
const currentRevenue =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(s.price),
        0
      ) AS total
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '30 days'
  `);

const previousRevenue =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(s.price),
        0
      ) AS total
    FROM reservations r
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '60 days'
      AND r.created_at <
          NOW() - INTERVAL '30 days'
  `);

const currentRevenueValue =
  Number(
    currentRevenue.rows[0].total
  );

const previousRevenueValue =
  Number(
    previousRevenue.rows[0].total
  );

console.log(
  "Current Revenue:",
  currentRevenueValue
);

console.log(
  "Previous Revenue:",
  previousRevenueValue
);
const revenueGrowth =
  previousRevenueValue > 0
    ? (
        ((currentRevenueValue -
          previousRevenueValue) /
          previousRevenueValue) *
        100
      ).toFixed(1)
    : currentRevenueValue > 0
    ? "new"
    : 0;
      const currentBookings =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '30 days'
  `);

const previousBookings =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '60 days'
      AND created_at <
          NOW() - INTERVAL '30 days'
  `);

const currentBookingsValue =
  Number(
    currentBookings.rows[0].total
  );

const previousBookingsValue =
  Number(
    previousBookings.rows[0].total
  );

console.log(
  "Current Bookings:",
  currentBookingsValue
);

console.log(
  "Previous Bookings:",
  previousBookingsValue
);
const bookingGrowth =
  previousBookingsValue > 0
    ? (
        ((currentBookingsValue -
          previousBookingsValue) /
          previousBookingsValue) *
        100
      ).toFixed(1)
    : currentBookingsValue > 0
    ? "new"
    : 0;
   const bookings =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '${interval}'
  `);

     const activeCustomers =
  await pool.query(`
    SELECT
      COUNT(
        DISTINCT customer_id
      ) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '${interval}'
  `);

     const activeProviders =
  await pool.query(`
    SELECT
      COUNT(
        DISTINCT provider_id
      ) AS total
    FROM reservations
    WHERE status = 'confirmed'
      AND created_at >=
          NOW() - INTERVAL '${interval}'
  `);
const topProvider =
  await pool.query(`
    SELECT
      p.name,
      SUM(s.price) AS revenue
    FROM providers p
    JOIN services s
      ON s.provider_id = p.id
    JOIN reservations r
      ON r.listing_id = s.id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '${interval}'
    GROUP BY p.id, p.name
    ORDER BY revenue DESC
    LIMIT 1
  `);

const topCustomer =
  await pool.query(`
    SELECT
      u.email,
      SUM(s.price) AS spent
    FROM users u
    JOIN reservations r
      ON r.customer_id = u.id
    JOIN services s
      ON s.id = r.listing_id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '${interval}'
    GROUP BY u.id, u.email
    ORDER BY spent DESC
    LIMIT 1
  `);

const topService =
  await pool.query(`
    SELECT
      s.title,
      SUM(s.price) AS revenue
    FROM services s
    JOIN reservations r
      ON r.listing_id = s.id
    WHERE r.status = 'confirmed'
      AND r.created_at >=
          NOW() - INTERVAL '${interval}'
    GROUP BY s.id, s.title
    ORDER BY revenue DESC
    LIMIT 1
  `);
const avgRating =
  await pool.query(`
    SELECT
      COALESCE(
        ROUND(
          AVG(rating)::numeric,
          1
        ),
        0
      ) AS value
    FROM reviews
  `);
const couponsUsed =
  await pool.query(`
    SELECT
      COUNT(*) AS total
    FROM reservations
    WHERE coupon_code IS NOT NULL
  `);

const totalEmailsSent =
  await pool.query(`
    SELECT
      COALESCE(
        SUM(recipients_count),
        0
      ) AS total
    FROM coupon_campaigns
  `);
  const couponConversion =
  Number(
    totalEmailsSent.rows[0].total
  ) > 0
    ? (
        (Number(
          couponsUsed.rows[0].total
        ) /
          Number(
            totalEmailsSent.rows[0]
              .total
          )) *
        100
      ).toFixed(2)
    : 0;
  const revenueTrend =
  period === "12m"
    ? await pool.query(`
        SELECT
          TO_CHAR(
            DATE_TRUNC('month', r.created_at),
            'Mon'
          ) AS day,

          COALESCE(
            SUM(s.price),
            0
          ) AS revenue

        FROM reservations r

        JOIN services s
          ON s.id = r.listing_id

        WHERE r.status = 'confirmed'
          AND r.created_at >=
              NOW() - INTERVAL '${interval}'

        GROUP BY
          DATE_TRUNC('month', r.created_at)

        ORDER BY
          DATE_TRUNC('month', r.created_at)
      `)
    : await pool.query(`
        SELECT
          TO_CHAR(
            DATE_TRUNC('day', r.created_at),
            'DD/MM'
          ) AS day,

          COALESCE(
            SUM(s.price),
            0
          ) AS revenue

        FROM reservations r

        JOIN services s
          ON s.id = r.listing_id

        WHERE r.status = 'confirmed'
          AND r.created_at >=
              NOW() - INTERVAL '${interval}'

        GROUP BY
          DATE_TRUNC('day', r.created_at)

        ORDER BY
          DATE_TRUNC('day', r.created_at)
      `);
    res.json({
  success: true,

  revenue:
    revenue.rows[0].total,
revenueTrend:
  revenueTrend.rows,
  revenueGrowth,

  bookingGrowth,

  couponConversion,

  bookings:
    bookings.rows[0].total,

  activeCustomers:
    activeCustomers.rows[0].total,

  activeProviders:
    activeProviders.rows[0].total,

  avgRating:
    avgRating.rows[0].value,

  topProvider:
    topProvider.rows[0] ?? null,

  topCustomer:
    topCustomer.rows[0] ?? null,

  topService:
    topService.rows[0] ?? null,
});
    } catch (error) {
      console.error(error);

      res.status(500).json({
        success: false,
      });
    }
  }
);
export default router;