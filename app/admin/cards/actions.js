'use server';

import { redirect } from 'next/navigation';
import { authorized } from '@/lib/auth';
import { dialNumber } from '@/lib/cards';
import { db } from '@/lib/db';

export async function saveCard(form) {
  const user = await authorized();
  if (user?.role !== 'admin') redirect('/login');
  const field = key => String(form.get(key) ?? '').trim();
  const slug = field('slug');
  const first = field('first_name');
  const last = field('last_name');
  const title = field('title');
  const phone = field('phone');
  const email = field('email');
  const published = form.has('published');
  const valid = /^[a-z0-9][a-z0-9-]{0,59}$/.test(slug) && slug !== 'team'
    && [first, last, title].every(value => value && value.length <= 100 && !/[\r\n]/.test(value))
    && /^\+?[0-9 ().-]{7,32}$/.test(phone) && /^\d{7,15}$/.test(dialNumber(phone).replace('+', ''))
    && email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i.test(email);
  if (!valid) redirect('/admin/cards?error=invalid');

  const sql = db();
  const changed = form.has('edit')
    ? await sql`UPDATE contact_cards SET first_name=${first},last_name=${last},title=${title},
        phone=${phone},email=${email},published=${published} WHERE slug=${slug} RETURNING slug`
    : await sql`INSERT INTO contact_cards(slug,first_name,last_name,title,phone,email,published)
        VALUES (${slug},${first},${last},${title},${phone},${email},${published})
        ON CONFLICT DO NOTHING RETURNING slug`;
  redirect(changed.length ? '/admin/cards?saved=' + slug : '/admin/cards?error=conflict');
}
