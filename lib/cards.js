import { createHmac } from 'node:crypto';
import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
import { db } from './db';
import { eventDetails, shouldRecord } from './visit-parser.mjs';

export async function getCard(slug) {
  const [card] = await db()`SELECT * FROM contact_cards WHERE slug=${slug} AND published`;
  return card;
}

// Rotate per card and minute. The raw address never enters the event record.
function exchangeScope(request, slug) {
  const address = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for');
  if (!address || !process.env.NEXTAUTH_SECRET) return null;
  return createHmac('sha256', process.env.NEXTAUTH_SECRET)
    .update(JSON.stringify(['exchange', slug, Math.floor(Date.now() / 60000), address.split(',')[0].trim()]))
    .digest('hex');
}

// A null card identifies the team directory. Logging must never block contact access.
export async function logCardEvent(request, slug, action, contact = {}) {
  try {
    if (request.method !== 'POST' && !shouldRecord(request)) return;
    const d = eventDetails(request);
    const sql = db();
    // Serialize exchanges per card so simultaneous submissions see the same rolling limit.
    const exchanges = action === 'Exchange';
    const scope = exchanges ? exchangeScope(request, slug) : null;
    const lock = exchanges ? [sql`SELECT slug FROM contact_cards WHERE slug=${slug} FOR UPDATE`] : [];
    const results = await sql.transaction([
      ...lock,
      sql`INSERT INTO card_events (slug,action,country,region,city,device,browser,os,
          language,referrer_host,source,traffic_class,contact_name,contact_email,contact_phone,company,notes,exchange_scope)
          SELECT ${slug},${action},${d.country},${d.region},${d.city},${d.device},
          ${d.browser},${d.os},${d.language},${d.ref},${d.source},${d.traffic},
          ${contact.name ?? null},${contact.email ?? null},${contact.phone ?? null},
          ${contact.company ?? null},${contact.notes ?? null},${scope}
          WHERE (${slug}::text IS NULL OR EXISTS (
            SELECT 1 FROM contact_cards WHERE slug=${slug} AND published
          )) AND (${action} <> 'Exchange' OR (
            SELECT (${scope}::text IS NULL OR count(*) FILTER (WHERE exchange_scope = ${scope}) < 5)
              AND count(*) FILTER (
              WHERE (contact_email <> '' AND lower(contact_email) = lower(${contact.email ?? null}))
                OR (contact_phone <> '' AND contact_phone = ${contact.phone ?? null})
            ) = 0 FROM card_events
            WHERE slug=${slug} AND action='Exchange' AND visited_at > now() - interval '1 minute'
          )) RETURNING id`,
      ...(exchanges ? [sql`UPDATE card_events SET exchange_scope = NULL
        WHERE exchange_scope IS NOT NULL AND visited_at < now() - interval '1 minute'`] : []),
      sql`DELETE FROM card_events WHERE visited_at < now() - interval '90 days'`
    ]);
    return results[lock.length].length > 0;
  } catch {
    console.warn('Contact activity could not be recorded');
  }
}

export function dialNumber(phone) {
  return parsePhoneNumberFromString(phone)?.number ?? phone.replace(/[^+0-9]/g, '');
}

export function vcard(card) {
  const escape = value => value.replace(/[\\,;]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
  const first = escape(card.first_name);
  const last = escape(card.last_name);
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0', `N:${last};${first};;;`, `FN:${first} ${last}`,
    'ORG:Telegrapher', `TITLE:${escape(card.title)}`,
    `TEL;TYPE=CELL:${dialNumber(card.phone)}`,
    `EMAIL;TYPE=WORK:${escape(card.email)}`, 'URL:https://telegrapher.com/', 'END:VCARD'
  ];
  // Fold at 75 octets without splitting multibyte characters.
  return lines.map(line => {
    let result = '', length = 0;
    for (const character of line) {
      const size = Buffer.byteLength(character);
      if (length + size > 75) {
        result += '\r\n ';
        length = 1;
      }
      result += character;
      length += size;
    }
    return result;
  }).join('\r\n') + '\r\n';
}
