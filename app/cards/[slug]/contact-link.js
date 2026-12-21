'use client';

import styles from './style.module.css';

export default function ContactLink({ slug, action, href, children }) {
  function track() {
    const url = `/cards/${slug}/click?action=${action}`;
    if (!navigator.sendBeacon?.(url)) {
      fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
    }
  }
  return <a className={styles.row} href={href} onClick={track}>
    <div><span className="eyebrow">{action}</span><br/>{children}</div>
    <span aria-hidden="true">↗</span>
  </a>;
}
