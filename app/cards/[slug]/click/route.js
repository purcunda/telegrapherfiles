import { sameOrigin } from '@/lib/auth';
import { getCard, logCardEvent } from '@/lib/cards';

export async function POST(request, { params }) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const action = request.nextUrl.searchParams.get('action');
  if (!['Call', 'Email', 'Website', 'Brochure', 'Instagram', 'YouTube', 'Facebook', 'WhatsApp'].includes(action)) return new Response(null, { status: 400 });
  const { slug } = await params;
  if (!await getCard(slug)) return new Response(null, { status: 404 });
  await logCardEvent(request, slug, action);
  return new Response(null, { status: 204 });
}
