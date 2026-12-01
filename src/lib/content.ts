import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

async function single<C extends 'settings' | 'home' | 'about' | 'approach' | 'pricing'>(name: C) {
  const entry = await getEntry(name, name);
  if (!entry) throw new Error(`Missing singleton: src/content/singletons/${name}.yaml`);
  return entry.data as CollectionEntry<C>['data'];
}

export const getSettings = () => single('settings');
export const getHome = () => single('home');
export const getAbout = () => single('about');
export const getApproach = () => single('approach');
export const getPricing = () => single('pricing');

export async function getServices() {
  const items = await getCollection('services');
  return items.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

export async function getPosts() {
  const items = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getCaseStudies() {
  const items = await getCollection('caseStudies');
  return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Case studies are hidden from navigation until at least one exists. */
export async function hasCaseStudies() {
  return (await getCollection('caseStudies')).length > 0;
}

export async function getFaqs() {
  const items = await getCollection('faqs');
  return items.sort((a, b) => a.data.order - b.data.order);
}

export async function getTestimonials() {
  // Only show testimonials the client has consented to publish.
  return (await getCollection('testimonials')).filter((t) => t.data.consent);
}

export function slugifyTag(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export async function getOffers() {
  const items = await getCollection('offers');
  return items.sort((a, b) => a.data.order - b.data.order);
}

export async function getEngagements() {
  const items = await getCollection('engagements');
  return items.sort((a, b) => a.data.order - b.data.order);
}

/** Process steps with their linked engagement resolved, for the customer-journey component. */
export async function getJourney() {
  const [home, engagements] = await Promise.all([getHome(), getEngagements()]);
  return home.process.map((step) => {
    const e = step.engagement ? engagements.find((x) => x.id === step.engagement!.id) : undefined;
    return {
      title: step.title,
      body: step.body,
      engagement: e ? { id: e.id, title: e.data.title, price: e.data.price } : undefined,
    };
  });
}
