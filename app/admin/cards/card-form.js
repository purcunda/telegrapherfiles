'use client';

import { useState, useTransition } from 'react';
import Photo from './photo';
import { saveCard } from './actions';

export default function CardForm({ card }) {
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      const result = await saveCard(data);
      if (!result.error) form.reset();
      setMessage(result.error || 'Card saved.');
    });
  }

  return <form onSubmit={submit} onChange={() => setMessage('')} method="post">
    {card && <input type="hidden" name="edit" value="1"/>}
    <label>Permanent link ending
      <input required name="slug" readOnly={!!card} defaultValue={card?.slug}
        pattern="(?!team$)[a-z0-9][a-z0-9\-]{0,59}" placeholder="name-surname"/>
    </label>
    <label>Job title<input required name="title" maxLength={100} defaultValue={card?.title}/></label>
    <label>First name<input required name="first_name" maxLength={100} defaultValue={card?.first_name}/></label>
    <label>Last name<input required name="last_name" maxLength={100} defaultValue={card?.last_name}/></label>
    <label>Phone with country code<input required type="tel" name="phone" maxLength={32} defaultValue={card?.phone}/></label>
    <label>Work email<input required type="email" name="email" maxLength={254} defaultValue={card?.email}/></label>
    <Photo hasPhoto={card?.has_photo}/>
    <label>Publish on the public directory and direct link
      <input type="checkbox" name="published" defaultChecked={card?.published ?? true}/>
    </label>
    <button disabled={pending}>{card ? 'Save changes' : 'Create card'}</button>
    {message && <p role="status">{message}</p>}
  </form>;
}
