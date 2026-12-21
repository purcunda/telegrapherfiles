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
      const side = Math.min(image.width, image.height);
      canvas.width = canvas.height = Math.min(900, side);
      canvas.getContext('2d').drawImage(image, (image.width-side)/2, (image.height-side)/2,
        side, side, 0, 0, canvas.width, canvas.height);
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
    <label>Portrait (square crop)
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={prepare} aria-busy={busy}/>
    </label>
    <input type="hidden" name="photo" value={photo}/>
    {photo && <img width="96" height="96" src={photo} alt="Cropped portrait" style={{filter:'grayscale(1)'}}/>}
    {hasPhoto && !photo && <label>Remove existing portrait<input type="checkbox" name="remove_photo"/></label>}
  </div>;
}
