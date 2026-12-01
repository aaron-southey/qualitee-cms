import type { APIRoute, GetStaticPaths } from 'astro';
import { getCaseStudies, getPosts, getServices, slugifyTag } from '../../lib/content';
import { renderOgImage } from '../../lib/og';

export const prerender = true;

export const getStaticPaths = (async () => {
  const pages: { slug: string; title: string; eyebrow?: string }[] = [
    {
      slug: 'home',
      title: 'AI-led test automation. Engineered to last.',
      eyebrow: 'AI-led quality engineering',
    },
    {
      slug: 'services',
      title: 'Quality engineering services for growing product teams',
      eyebrow: 'Services',
    },
    {
      slug: 'how-we-work',
      title: 'A clear process, with a human accountable at every step',
      eyebrow: 'How we work',
    },
    { slug: 'pricing', title: 'Clear scope, fixed prices, measured outcomes', eyebrow: 'Pricing' },
    { slug: 'about', title: 'Expert judgement, accelerated by AI', eyebrow: 'About' },
    { slug: 'case-studies', title: 'Results from real engagements', eyebrow: 'Case studies' },
    { slug: 'insights', title: 'Practical thinking on software quality', eyebrow: 'Insights' },
    { slug: 'faq', title: 'Frequently asked questions', eyebrow: 'FAQ' },
    { slug: 'contact', title: 'Book a free consultation', eyebrow: 'Contact' },
    { slug: '404', title: 'Page not found', eyebrow: 'Error 404' },
    { slug: 'legal/privacy', title: 'Privacy policy', eyebrow: 'Legal' },
    { slug: 'legal/cookies', title: 'Cookie policy', eyebrow: 'Legal' },
    { slug: 'legal/terms', title: 'Website terms of use', eyebrow: 'Legal' },
    { slug: 'legal/ai-use', title: 'AI use statement', eyebrow: 'Legal' },
  ];
  const [services, studies, posts] = await Promise.all([getServices(), getCaseStudies(), getPosts()]);
  services.forEach((s) => pages.push({ slug: `services/${s.id}`, title: s.data.title, eyebrow: 'Service' }));
  studies.forEach((c) =>
    pages.push({ slug: `case-studies/${c.id}`, title: c.data.title, eyebrow: 'Case study' }),
  );
  posts.forEach((p) => pages.push({ slug: `insights/${p.id}`, title: p.data.title, eyebrow: 'Insights' }));
  [...new Set(posts.flatMap((p) => p.data.tags))].forEach((t) =>
    pages.push({ slug: `insights/tags/${slugifyTag(t)}`, title: t, eyebrow: 'Insights' }),
  );
  return pages.map(({ slug, ...props }) => ({ params: { slug }, props }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOgImage(props as { title: string; eyebrow?: string });
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
};
