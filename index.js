const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.PGSSLMODE === 'no-verify'
    ? { rejectUnauthorized: false }
    : undefined,
  connectionTimeoutMillis: 5000,
});

exports.handler = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(`
      UPDATE capsules AS c
         SET opened_at = NOW() AT TIME ZONE 'UTC'
        FROM users AS u
       WHERE u.id = c.user_id
         AND c.opened_at IS NULL
         AND c.open_at <= NOW() AT TIME ZONE 'UTC'
      RETURNING
        c.id,
        c.user_id,
        c.title,
        COALESCE(c.recipient_email, u.email) AS recipient
    `);

    for (const capsule of result.rows) {
      await client.query(
        `INSERT INTO notifications
           (capsule_id, user_id, recipient, message, event_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (event_id) DO NOTHING`,
        [
          capsule.id,
          capsule.user_id,
          capsule.recipient,
          `Your capsule "${capsule.title}" is now open.`,
          `capsule.opened:${capsule.id}`,
        ]
      );
    }

    await client.query('COMMIT');

    return {
      type: 'capsule.opened',
      count: result.rows.length,
      capsules: result.rows.map((capsule) => ({
        capsuleId: capsule.id,
        userId: capsule.user_id,
        title: capsule.title,
        recipient: capsule.recipient,
      })),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};
