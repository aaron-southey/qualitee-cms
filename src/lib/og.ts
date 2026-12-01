import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const fontDir = (pkg: string) => join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files');
let fonts: { name: string; data: Buffer; weight: 400 | 600; style: 'normal' }[] | undefined;
const loadFonts = () =>
  (fonts ??= [
    {
      name: 'Fraunces',
      data: readFileSync(join(fontDir('fraunces'), 'fraunces-latin-600-normal.woff')),
      weight: 600,
      style: 'normal',
    },
    {
      name: 'Inter',
      data: readFileSync(join(fontDir('inter'), 'inter-latin-400-normal.woff')),
      weight: 400,
      style: 'normal',
    },
    {
      name: 'Inter',
      data: readFileSync(join(fontDir('inter'), 'inter-latin-600-normal.woff')),
      weight: 600,
      style: 'normal',
    },
  ]);

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

export async function renderOgImage({
  title,
  eyebrow,
}: {
  title: string;
  eyebrow?: string;
}): Promise<Buffer> {
  const tree = h(
    'div',
    {
      width: 1200,
      height: 630,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 80px',
      background: '#0f2a33',
      color: '#f3f7f6',
      fontFamily: 'Inter',
    },
    [
      h('div', { display: 'flex', alignItems: 'center', gap: 16 }, [
        h(
          'div',
          {
            width: 48,
            height: 48,
            borderRadius: 12,
            background: '#6cc9c6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          },
          {
            type: 'svg',
            props: {
              width: 28,
              height: 28,
              viewBox: '0 0 24 24',
              children: {
                type: 'path',
                props: {
                  d: 'M5 12.5l4.5 4.5L19 7.5',
                  fill: 'none',
                  stroke: '#0f2a33',
                  strokeWidth: 3,
                  strokeLinecap: 'round',
                  strokeLinejoin: 'round',
                },
              },
            },
          },
        ),
        h('div', { fontFamily: 'Fraunces', fontSize: 36, fontWeight: 600 }, 'Qualitee'),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: 20 }, [
        ...(eyebrow
          ? [
              h(
                'div',
                {
                  fontSize: 26,
                  fontWeight: 600,
                  color: '#f4a066',
                  textTransform: 'uppercase',
                  letterSpacing: 2,
                },
                eyebrow,
              ),
            ]
          : []),
        h(
          'div',
          {
            fontFamily: 'Fraunces',
            fontSize: title.length > 60 ? 56 : 68,
            fontWeight: 600,
            lineHeight: 1.1,
            maxWidth: 1000,
          },
          title,
        ),
      ]),
      h(
        'div',
        { display: 'flex', width: '100%', justifyContent: 'space-between', fontSize: 26, color: '#b9cbcc' },
        [h('div', {}, 'AI speed. Expert judgement.'), h('div', {}, 'Software testing consultancy · UK')],
      ),
    ],
  );
  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: loadFonts(),
  });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
