import { getCard, logCardEvent, vcard } from '@/lib/cards';

export async function GET(request, { params }) {
  const { slug } = await params;
  const card = await getCard(slug);
  if (!card) return new Response(null, { status: 404 });
  await logCardEvent(request, slug, 'Save contact');
  return new Response(vcard(card), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}.vcf"`,
      'Cache-Control': 'no-store'
    }
  });
}
