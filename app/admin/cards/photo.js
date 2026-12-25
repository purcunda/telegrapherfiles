'use client';

import { useEffect, useRef, useState } from 'react';

export default function Photo({ hasPhoto }) {
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    const form = input.current.form;
    const clear = () => setPhoto('');
    form.addEventListener('reset', clear);
    return () => form.removeEventListener('reset', clear);
  }, []);

  // Resize camera images before submitting to stay within the server action body limit.
  async function prepare(event) {
    const file = event.target.files[0];
    setPhoto('');
    input.current.setCustomValidity('');
    if (!file) return;
    setBusy(true);
    input.current.setCustomValidity('Preparing photo…');
    try {
      const image = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 900 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      setPhoto(canvas.toDataURL('image/jpeg', 0.83));
      input.current.setCustomValidity('');
    } catch {
      input.current.setCustomValidity('Choose a valid JPEG, PNG or WebP image.');
      input.current.reportValidity();
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <label>Portrait
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={prepare} aria-busy={busy}/>
    </label>
    <input type="hidden" name="photo" value={photo}/>
    {photo && <img width="96" src={photo} alt="Portrait preview" style={{filter:'grayscale(1)'}}/>}
    {hasPhoto && !photo && <label>Remove existing portrait<input type="checkbox" name="remove_photo"/></label>}
  </div>;
}
