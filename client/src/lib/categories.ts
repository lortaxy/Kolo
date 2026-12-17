import type { CategoryId } from '../types';

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  city: '#3D5AFE',
  comfort: '#14A89B',
  premium: '#1B2433',
  xl: '#F97316',
  electric: '#22B15A',
};

/** Top-down car illustration facing up (north). Rotate with CSS to show heading. */
export function carSvg(category: CategoryId, width = 22): string {
  const h = category === 'xl' ? 50 : 42;
  const color = CATEGORY_COLORS[category];
  const accent =
    category === 'premium'
      ? `<rect x="9.4" y="4" width="1.2" height="${h - 8}" fill="#E5B341"/>`
      : category === 'electric'
        ? `<path d="m11.2 19-3.4 6.4h2.8l-1 6.2 3.8-7.2h-2.8z" fill="#fff"/>`
        : '';
  return `<svg width="${width}" height="${Math.round((width * h) / 20)}" viewBox="0 0 20 ${h}" aria-hidden="true">
    <rect x="1.5" y="1.5" width="17" height="${h - 3}" rx="7" fill="${color}" stroke="#fff" stroke-width="1.6"/>
    <path d="M4.6 11.5c1.8-1.8 9-1.8 10.8 0l-.9 4.6H5.5z" fill="rgba(255,255,255,.78)"/>
    <rect x="4.6" y="16.5" width="10.8" height="${h - 28}" rx="2.4" fill="rgba(0,0,0,.2)"/>
    <path d="M5.2 ${h - 10}h9.6l.8-3.6c-2.8-1.1-8.4-1.1-11.2 0z" fill="rgba(255,255,255,.6)"/>
    ${accent}
  </svg>`;
}
