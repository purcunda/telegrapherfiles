'use server';

import { revalidatePath } from 'next/cache';
import sharp from 'sharp';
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
    && email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email);
  if (!valid) return { error: 'Check the contact details and link ending. The name team is reserved.' };

  let photo = null;
  const data = field('photo');
  if (data) {
    if (!data.startsWith('data:image/jpeg;base64,') || data.length > 850000) return { error: 'Choose a valid portrait image.' };
    try {
      const jpeg = Buffer.from(data.split(',')[1], 'base64');
      if (jpeg.readUInt16BE() !== 0xffd8) throw new Error('Invalid photo');
      const image = await sharp(jpeg, { limitInputPixels: 1000000 }).rotate().resize(800, 800, { fit: 'inside', withoutEnlargement: true }).grayscale().webp().toBuffer();
      photo = 'data:image/webp;base64,' + image.toString('base64');
    } catch {
      return { error: 'Choose a valid portrait image.' };
    }
  }
  const sql = db();
  const changed = form.has('edit')
    ? await sql`UPDATE contact_cards SET first_name=${first},last_name=${last},title=${title},
        photo=CASE WHEN ${form.has('remove_photo')} THEN '' ELSE COALESCE(${photo},photo) END,
        phone=${phone},email=${email},published=${published} WHERE slug=${slug} RETURNING slug`
    : await sql`INSERT INTO contact_cards(slug,first_name,last_name,title,phone,email,published,photo)
        VALUES (${slug},${first},${last},${title},${phone},${email},${published},${photo})
        ON CONFLICT DO NOTHING RETURNING slug`;
  if (!changed.length) return { error: 'Link already in use or card missing.' };
  revalidatePath('/admin/cards');
  return { success: true };
}
