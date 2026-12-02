import { pool, withTransaction } from '../db.js';

const TENANT_SLUG = 'club-maera-alta';
const VENUE_ID = 'VN-MAERAALTA';
const EVENT_ID = 'EV-MAERAALTA-20261127';
const TITLE = 'Salto de la sardina';
const ACCESSIBLE_SEATS = 0;
const publishOnly = process.argv.includes('--publicar');

const page = `
import { Cart, Checkout, SeatPicker, formatDate, useEvent } from '@teatralia/ui';

export default function EventoSaltoDeLaSardina() {
  const event = useEvent();

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', minHeight: '100vh' }}>
      <header style={{ background: '#0e7490', color: '#fff', padding: '40px 24px' }}>
        <p>Club Maera Alta</p>
        <h1>{event.title}</h1>
        <p>{formatDate(event.starts_at)} · {event.venue}</p>
      </header>
      <section style={{ maxWidth: 1040, margin: '0 auto', padding: 24 }}>
        <h2>Elige tu butaca</h2>
        <SeatPicker />
        <Cart />
        <Checkout />
      </section>
    </main>
  );
}
`;

async function main() {
  if (publishOnly) {
    await withTransaction(async (db) => {
      const result = await db.query(
        `UPDATE events SET published = true
         WHERE id = $1 AND tenant_id = (SELECT id FROM tenants WHERE slug = $2)
         RETURNING id`,
        [EVENT_ID, TENANT_SLUG],
      );
      if (result.rowCount !== 1) {
        throw new Error(`No se encontró el evento ${EVENT_ID} para ${TENANT_SLUG}`);
      }
    });
    console.log(`Evento publicado: ${EVENT_ID}`);
    return;
  }

  await withTransaction(async (db) => {
    const tenantResult = await db.query<{ id: string }>(
      'SELECT id FROM tenants WHERE slug = $1',
      [TENANT_SLUG],
    );
    const tenantId = tenantResult.rows[0]?.id;
    if (!tenantId) throw new Error(`No existe el promotor ${TENANT_SLUG}`);

    const venueExists = await db.query('SELECT 1 FROM venues WHERE id = $1', [VENUE_ID]);
    if (venueExists.rows.length) throw new Error(`Ya existe el recinto ${VENUE_ID}`);

    const eventExists = await db.query('SELECT 1 FROM events WHERE id = $1', [EVENT_ID]);
    if (eventExists.rows.length) throw new Error(`Ya existe el evento ${EVENT_ID}`);

    await db.query(
      `INSERT INTO venues (id, tenant_id, name, city, capacity, accessible_seats)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [VENUE_ID, tenantId, 'Salón de actos', 'Valencia', 45, ACCESSIBLE_SEATS],
    );

    await db.query(
      `INSERT INTO events (
         id, tenant_id, title, venue, venue_id, city, category, status,
         starts_at, page_tsx, fee_cents, commission_bps, published
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, false)`,
      [
        EVENT_ID, tenantId, TITLE, 'Salón de actos, Valencia', VENUE_ID,
        'Valencia', 'humor', 'on_sale', '2026-11-27T22:00:00+01:00',
        page, 0, 750,
      ],
    );

    await db.query(
      `INSERT INTO seats (event_id, id, zone, row_label, number, price_cents)
       SELECT $1, r.row_label || '-' || g.seat_number::text,
              'general', r.row_label, g.seat_number, $2
       FROM (VALUES ('A', 10), ('B', 10), ('C', 10), ('D', 10), ('E', 5))
            AS r(row_label, seats_in_row)
       CROSS JOIN LATERAL generate_series(1, r.seats_in_row) AS g(seat_number)`,
      [EVENT_ID, 1850],
    );
  });

  console.log(`Creado como borrador: ${EVENT_ID}, con 45 butacas a 18,50 €.`);
}

main()
  .catch((error: unknown) => {
    console.error('No se pudo completar el alta:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
