import { parsePhoneNumberFromString } from 'libphonenumber-js/min';
import { db } from './db';
import { eventDetails, shouldRecord } from './visit-parser.mjs';

export async function getCard(slug) {
  const [card] = await db()`SELECT * FROM contact_cards WHERE slug=${slug} AND published`;
  return card;
}

// A null card identifies the team directory. Logging must never block contact access.
export async function logCardEvent(request, slug, action) {
  try {
    if (request.method !== 'POST' && !shouldRecord(request)) return;
    const d = eventDetails(request);
    const sql = db();
    await sql.transaction([
      sql`INSERT INTO card_events (slug,action,country,region,city,device,browser,os,
          language,referrer_host,source,traffic_class)
          VALUES (${slug},${action},${d.country},${d.region},${d.city},${d.device},
          ${d.browser},${d.os},${d.language},${d.ref},${d.source},${d.traffic})`,
      sql`DELETE FROM card_events WHERE visited_at < now() - interval '90 days'`
    ]);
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
