import { activateScheduled } from '@/lib/enterprise';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { db, baseUrl } from '@/lib/db';
import { dialNumber, getCard, logCardEvent } from '@/lib/cards';
import QRCode from 'qrcode';
import BusinessCard from './business-card';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import styles from './style.module.css';

export const metadata = { title: 'Contacts | Telegrapher', description: 'Connect with the Telegrapher team.' };

export default async function Contacts({ params, searchParams }) {
  const { slug } = await params;
  const directory = slug === 'team';
  const cards = directory
    ? await db()`SELECT slug,first_name,last_name,title FROM contact_cards WHERE published ORDER BY first_name,last_name`
    : [];
  const card = directory ? null : await getCard(slug);
  if (!directory && !card) notFound();

  const h = await headers();
  const { src } = await searchParams;
  const url = new URL('/cards/' + slug, baseUrl());
  if (src === 'qr' || src === 'qa') url.searchParams.set('src', src);
  if (!h.has('next-router-prefetch') && !h.has('rsc')) {
    after(() => logCardEvent({ headers: h, url, method: 'GET' }, directory ? null : slug, 'View'));
  }

  if (directory) return <main className={styles.wrap}>
    <span className="eyebrow"><i/> Telegrapher</span>
    <h1>Meet the team.</h1>
    <section className="panel">
      {cards.map(person => <a key={person.slug} href={'/cards/' + person.slug} className={styles.row}>
        <div><h3>{person.first_name} {person.last_name}</h3><p>{person.title}</p></div>
        <span aria-hidden="true">↗</span>
      </a>)}
      {!cards.length && <p>No contacts available.</p>}
    </section>
  </main>;

  await activateScheduled().catch(error => console.warn('[schedule] unavailable', error?.name));
  const [brochure] = await db()`SELECT a.slug FROM assets a
    JOIN versions v ON v.id=a.active_version AND v.slug=a.slug
    WHERE a.slug='brochure' AND a.published AND a.archived_at IS NULL`;
  const link = new URL('/cards/' + slug, baseUrl()).href;
  const qr = await QRCode.toDataURL(link + '?src=qr', { width: 480, margin: 4 });
  return <BusinessCard hasBrochure={Boolean(brochure)} card={card} phone={dialNumber(card.phone)} link={link} qr={qr}/>;
}
