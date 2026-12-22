'use client';

import { useActionState, useRef, useState } from 'react';
import { FaFacebook, FaFacebookMessenger, FaInstagram, FaLinkedin, FaWhatsapp, FaYoutube } from 'react-icons/fa6';
import { FiCopy, FiMail, FiMenu, FiMessageSquare, FiShield, FiX } from 'react-icons/fi';
import { exchange } from './exchange';
import styles from './style.module.css';

function Share({ link, qr }) {
  const [copied, setCopied] = useState('');
  const encoded = encodeURIComponent(link);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied('Link copied');
    } catch {
      setCopied(link);
    }
  }
  return <div className={styles.share}>
    <h2>Scan Telegrapher Business Card</h2>
    <img src={qr} width="200" height="200" alt="QR code for this card"/>
    <button onClick={copy}><FiCopy/> <span aria-live="polite">{copied || 'Copy link'}</span></button>
    <a href={'sms:?body=' + encoded}><FiMessageSquare/>Text this card</a>
    <a href={'mailto:?body=' + encoded}><FiMail/>Email this card</a>
    <a href={'https://wa.me/?text=' + encoded}><FaWhatsapp/>Send via WhatsApp</a>
    <a href={'fb-messenger://share/?link=' + encoded}><FaFacebookMessenger/>Send via Messenger</a>
    <a href={'https://www.linkedin.com/sharing/share-offsite/?url=' + encoded}><FaLinkedin/>Send via LinkedIn</a>
  </div>;
}

function Exchange({ card }) {
  const [values, setValues] = useState({});
  function field(name) {
    return {
      name,
      value: values[name] ?? '',
      onChange: event => setValues({ ...values, [name]: event.target.value })
    };
  }
  const [more, setMore] = useState(false);
  const [result, submit, pending] = useActionState(exchange, null);
  if (result?.success) return <div role="status">
    <h2>Thank you!</h2>
    <p>Your details have been shared with Telegrapher for {card.first_name}.</p>
  </div>;

  return <form className={styles.exchange} action={submit}>
    <input type="hidden" name="slug" value={card.slug}/>
    <h2>Let’s connect!</h2>
    <p>Share your contact information with<br/><strong>{card.first_name}</strong></p>
    <input {...field('name')} aria-label="Name" placeholder="Name" autoComplete="name" required maxLength={100}/>
    <div className={styles.pair}>
      <input {...field('email')} aria-label="Email" placeholder="Email" type="email" autoComplete="email" maxLength={254}/>
      <span>or</span>
      <input {...field('phone')} aria-label="Phone number" placeholder="Phone number" type="tel" autoComplete="tel" maxLength={32}/>
    </div>
    {more ? <>
      <input {...field('company')} aria-label="Company" placeholder="Company" autoComplete="organization" maxLength={120}/>
      <input {...field('notes')} aria-label="Notes" placeholder="Notes" maxLength={500}/>
    </> : <button type="button" onClick={() => setMore(true)}>+ Add more information</button>}
    {result?.error && <p role="alert">{result.error}</p>}
    <button type="submit" disabled={pending}>{pending ? 'Connecting…' : 'Connect'}</button>
    <small><FiShield size={22}/><span>By submitting, you share these details with Telegrapher administrators for follow-up by {card.first_name}. Available for 90 days. <a href="/privacy">Privacy notice</a></span></small>
  </form>;
}

export default function BusinessCard({ hasBrochure, card, phone, link, qr }) {
  const dialog = useRef(null);
  const [sheet, setSheet] = useState(null);
  function open(name) {
    setSheet(name);
    dialog.current.showModal();
  }
  function track(action) {
    const url = `/cards/${card.slug}/click?action=${action}`;
    if (!navigator.sendBeacon?.(url)) {
      fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
    }
  }
  return <main className={styles.card}>
    <img className={styles.photo} src={card.photo || '/card-studio.webp'} alt=""/>
    <button className={styles.menu} aria-label="Menu" onClick={() => open('Share card')}><FiMenu size={23}/></button>
    <section className={styles.panel}>
      <div className={styles.identity}>
        <div><h1>{card.first_name} {card.last_name}</h1><p>{card.title}</p></div>
        <a href="https://telegrapher.com/" onClick={() => track('Website')}>
          <img src="/logo.svg" alt="Telegrapher"/>
        </a>
      </div>
      <div className={styles.buttons}>
        <button onClick={() => open('Exchange contacts')}>Exchange contacts</button>
        <a href={`/cards/${card.slug}/save`}>Save contact</a>
        <a href={'tel:' + phone} onClick={() => track('Call')}>Call me</a>
        <a href={'mailto:' + encodeURIComponent(card.email).replace('%40', '@')} onClick={() => track('Email')}>Email me</a>
        <div className={hasBrochure ? styles.resources : styles.buttons}>
          <a href="https://telegrapher.com/" onClick={() => track('Website')}>Website</a>
          {hasBrochure && <a href="https://files.telegrapher.com/brochure" onClick={() => track('Brochure')}>Brochure</a>}
        </div>
      </div>
      <div className={styles.social}>
        <a aria-label="Facebook" href="https://www.facebook.com/telegrapherloudspeakers/" onClick={() => track('Facebook')}><FaFacebook/></a>
        <a aria-label="Instagram" href="https://www.instagram.com/telegrapherloudspeakers/" onClick={() => track('Instagram')}><FaInstagram/></a>
        <a aria-label="YouTube" href="https://www.youtube.com/@telegrapher" onClick={() => track('YouTube')}><FaYoutube/></a>
        <a aria-label="WhatsApp" href={'https://wa.me/' + phone.replace(/\D/g, '')} onClick={() => track('WhatsApp')}><FaWhatsapp/></a>
      </div>
    </section>
    <dialog ref={dialog} className={styles.dialog} aria-label={sheet || 'Contact'}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
      onClose={() => setSheet(null)}>
      <div className={styles.inner}>
        <button className={styles.close} aria-label="Close" onClick={() => dialog.current.close()}><FiX size={20}/></button>
        {sheet === 'Share card' && <Share link={link} qr={qr}/>}
        {sheet === 'Exchange contacts' && <Exchange card={card}/>}
      </div>
    </dialog>
  </main>;
}
