import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const fontDir = (pkg: string) => join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files');
let fonts: { name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' }[] | undefined;
const loadFonts = () =>
  (fonts ??= [
    {
      name: 'Fraunces',
      data: readFileSync(join(fontDir('fraunces'), 'fraunces-latin-600-normal.woff')),
      weight: 600,
      style: 'normal',
    },
    {
      name: 'Schibsted Grotesk',
      data: readFileSync(join(fontDir('schibsted-grotesk'), 'schibsted-grotesk-latin-400-normal.woff')),
      weight: 400,
      style: 'normal',
    },
    {
      name: 'Schibsted Grotesk',
      data: readFileSync(join(fontDir('schibsted-grotesk'), 'schibsted-grotesk-latin-600-normal.woff')),
      weight: 600,
      style: 'normal',
    },
    {
      name: 'Schibsted Grotesk',
      data: readFileSync(join(fontDir('schibsted-grotesk'), 'schibsted-grotesk-latin-700-normal.woff')),
      weight: 700,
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
      fontFamily: 'Schibsted Grotesk',
    },
    [
      h('div', { display: 'flex', alignItems: 'center', gap: 18 }, [
        {
          type: 'svg',
          props: {
            width: 52,
            height: 52,
            viewBox: '0 0 32 32',
            fill: 'none',
            stroke: '#f2918b',
            strokeWidth: 1.8,
            strokeLinejoin: 'round',
            strokeLinecap: 'round',
            children: [
              { type: 'path', props: { d: 'M16 2 28.1 9v14L16 30 3.9 23V9z' } },
              { type: 'path', props: { d: 'M9.9 12.5h12.2L16 23z' } },
              {
                type: 'path',
                props: {
                  d: 'M16 2 9.9 12.5 3.9 9M9.9 12.5 3.9 23M16 2l6.1 10.5L28.1 9M22.1 12.5 28.1 23M16 23v7M16 23H3.9M16 23h12.1',
                },
              },
            ],
          },
        },
        h('div', { fontFamily: 'Fraunces', fontSize: 34, fontWeight: 600, letterSpacing: 8 }, 'QUALITEE'),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: 20 }, [
        ...(eyebrow
          ? [
              h(
                'div',
                {
                  fontSize: 26,
                  fontWeight: 600,
                  color: '#6cc9c6',
                },
                eyebrow,
              ),
            ]
          : []),
        h(
          'div',
          {
            fontFamily: 'Schibsted Grotesk',
            fontSize: title.length > 60 ? 56 : 68,
            fontWeight: 700,
            letterSpacing: -1.5,
            lineHeight: 1.1,
            maxWidth: 900,
          },
          title,
        ),
      ]),
      h(
        'div',
        { display: 'flex', width: '100%', justifyContent: 'space-between', fontSize: 26, color: '#b9cbcc' },
        [h('div', {}, 'AI speed. Quality to a tee.'), h('div', {}, 'qualitee.co')],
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
