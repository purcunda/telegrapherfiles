import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { after } from 'next/server';
import { db, baseUrl } from '@/lib/db';
import { dialNumber, getCard, logCardEvent } from '@/lib/cards';
import ContactLink from './contact-link';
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

  return <main className={styles.wrap}>
    <a href="/cards/team" className="subtle">← All contacts</a>
    <section className="panel">
      <div className={styles.mark} aria-hidden="true">{card.first_name[0]}{card.last_name[0]}</div>
      <h1>{card.first_name} {card.last_name}</h1>
      <p>{card.title} · Telegrapher</p>
      <a className={styles.save} href={`/cards/${slug}/save`}>Save contact ↓</a>
      <ContactLink slug={slug} action="Call" href={'tel:' + dialNumber(card.phone)}>{card.phone}</ContactLink>
      <ContactLink slug={slug} action="Email" href={'mailto:' + encodeURIComponent(card.email).replace('%40', '@')}>{card.email}</ContactLink>
      <ContactLink slug={slug} action="Website" href="https://telegrapher.com/">telegrapher.com</ContactLink>
    </section>
  </main>;
}
