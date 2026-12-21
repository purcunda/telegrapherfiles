import { redirect } from 'next/navigation';
import CardForm from './card-form';
import QRCode from 'qrcode';
import { authorized } from '@/lib/auth';
import { db, baseUrl } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function Card({ card }) {
  const url = new URL('/cards/' + card.slug, baseUrl()).href;
  const qr = card.published && await QRCode.toDataURL(url + '?src=qr', { width: 1024 });
  return <div className="assetcard">
    <h3>{card.first_name} {card.last_name} · {card.title}</h3>
    {qr ? <div className="actions">
      <a className="action-link break" href={url}>{url}</a>
      <a className="action-link" href={qr} download={card.slug + '.png'}>Download QR ↓</a>
    </div> : <p>Unpublished</p>}
    <details><summary>Edit card</summary><CardForm card={card}/></details>
  </div>;
}

export default async function Cards({ searchParams }) {
  const user = await authorized();
  if (!user) redirect('/login');
  if (user.role !== 'admin') return <main>Access denied.</main>;
  const { filter, before } = await searchParams;
  const sql = db();
  const cards = await sql`SELECT slug,first_name,last_name,title,phone,email,published,NULLIF(photo,'') IS NOT NULL AS has_photo FROM contact_cards ORDER BY first_name,last_name`;
  const selected = filter === 'team' || cards.some(c => c.slug === filter) ? filter : '';
  const cursor = typeof before === 'string' && /^\d{1,18}$/.test(before) ? before : null;
  const events = await sql`SELECT * FROM card_events
    WHERE visited_at >= now() - interval '90 days'
      AND (${selected} = '' OR coalesce(slug,'team') = ${selected})
      AND (${cursor}::bigint IS NULL OR id < ${cursor})
    ORDER BY id DESC LIMIT 51`;

  return <main>
    <a className="action-link" href="/admin">← Asset manager</a>
    <h1>Business cards.</h1>
    <a className="action-link" href="/cards/team">{new URL('/cards/team', baseUrl()).href}</a>
    <section className="panel">
      <h2>New contact</h2>
      <CardForm/>
    </section>
    <section className="panel">
      <h2>Team</h2>
      {cards.map(card => <Card key={card.slug} card={card}/>)}
    </section>
    <section className="panel" id="activity">
      <h2>Contact activity</h2>
      <p>Last 90 days · UTC · Requests and clicks can include repeat visits and automated traffic.</p>
      <form action="/admin/cards#activity">
        <label>Card<select name="filter" defaultValue={selected}>
          <option value="">All pages</option>
          <option value="team">Team directory</option>
          {cards.map(c => <option key={c.slug} value={c.slug}>{c.first_name} {c.last_name}</option>)}
        </select></label>
        <button>Filter</button>
      </form>
      <div style={{overflowX:'auto'}}>
        <table className="analytics-table">
          <thead><tr><th>UTC</th><th>Card</th><th>Action</th><th>Approx. location</th><th>Device</th><th>Source</th><th>Traffic</th></tr></thead>
          <tbody>{events.slice(0,50).map(event => <tr key={event.id}>
            <td>{new Date(event.visited_at).toISOString().slice(0,19).replace('T',' ')}</td>
            <td>{event.slug ?? 'Team'}</td><td>{event.action}
              {event.contact_name && <div className="break">
                <strong>{event.contact_name}</strong>
                {[event.contact_email,event.contact_phone,event.company,event.notes].map((value,index) =>
                  value && <small key={index}>{value}</small>)}
              </div>}
            </td>
            <td>{[event.city,event.region,event.country].filter(Boolean).join(', ') || '—'}</td>
            <td>{event.device}<small>{[event.browser,event.os,event.language].filter(Boolean).join(' · ')}</small></td>
            <td>{event.source}<small>{event.referrer_host}</small></td><td>{event.traffic_class}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {!events.length && <p>No activity recorded.</p>}
      {events.length > 50 && <a className="action-link" href={`?filter=${selected}&before=${events[49].id}#activity`}>Older activity →</a>}
    </section>
  </main>;
}
