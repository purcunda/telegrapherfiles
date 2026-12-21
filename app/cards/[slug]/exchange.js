'use server';

import { headers } from 'next/headers';
import { sameOrigin } from '@/lib/auth';
import { logCardEvent } from '@/lib/cards';
import { baseUrl } from '@/lib/db';

export async function exchange(previous, form) {
  const field = key => String(form.get(key) ?? '').trim();
  const slug = field('slug');
  const request = { headers: await headers(), method: 'POST', url: baseUrl() };
  if (!sameOrigin(request) || !/^[a-z0-9][a-z0-9-]{0,59}$/.test(slug)) {
    return { error: 'Please reload this card and try again.' };
  }

  const name = field('name');
  const email = field('email');
  const phone = field('phone');
  const company = field('company');
  const notes = field('notes');
  if (!name || name.length > 100 || company.length > 120 || notes.length > 500 || (!email && !phone)) {
    return { error: 'Enter your name and an email address or phone number.' };
  }
  if (email && (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
    return { error: 'Check your email address.' };
  }
  if (phone && (!/^\+?[0-9 ().-]{7,32}$/.test(phone) || !/^\d{7,16}$/.test(phone.replace(/\D/g, '')))) {
    return { error: 'Check your phone number.' };
  }
  const saved = await logCardEvent(request, slug, 'Exchange', { name, email, phone, company, notes });
  return saved ? { success: true } : { error: 'Could not share your details. Please try again in a minute.' };
}
