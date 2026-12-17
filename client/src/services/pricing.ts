import type { CategoryId, FareLine, Quote } from '../types';

export const CURRENCY = 'EUR';
const BOOKING_FEE = 0.6;

interface CategoryDefinition {
  id: CategoryId;
  name: string;
  tagline: string;
  vehicle: string;
  seats: number;
  base: number;
  perKm: number;
  perMin: number;
  minimum: number;
}

export const CATEGORIES: readonly CategoryDefinition[] = [
  { id: 'city', name: 'City', tagline: 'Affordable everyday rides', vehicle: 'Compact hatchback', seats: 4, base: 1.0, perKm: 0.55, perMin: 0.12, minimum: 3.0 },
  { id: 'comfort', name: 'Comfort', tagline: 'Newer cars, extra legroom', vehicle: 'Mid-size sedan', seats: 4, base: 1.5, perKm: 0.75, perMin: 0.16, minimum: 4.5 },
  { id: 'premium', name: 'Premium', tagline: 'Executive cars, top-rated drivers', vehicle: 'Executive sedan', seats: 4, base: 3.0, perKm: 1.3, perMin: 0.28, minimum: 9.0 },
  { id: 'xl', name: 'XL', tagline: 'Room for the whole group', vehicle: '7-seat minivan', seats: 6, base: 2.0, perKm: 0.95, perMin: 0.2, minimum: 6.0 },
  { id: 'electric', name: 'Electric', tagline: 'Zero tailpipe emissions', vehicle: 'Electric sedan', seats: 4, base: 1.5, perKm: 0.7, perMin: 0.15, minimum: 4.0 },
];

const round = (n: number) => Math.round(n * 100) / 100;

export function buildQuote(distanceM: number, durationS: number): Quote {
  const km = distanceM / 1000;
  const minutes = durationS / 60;

  const options = CATEGORIES.map(({ base, perKm, perMin, minimum, ...meta }) => {
    const lines: FareLine[] = [
      { label: 'Base fare', amount: round(base) },
      { label: `Distance (${km.toFixed(1)} km)`, amount: round(km * perKm) },
      { label: `Time (${Math.max(1, Math.round(minutes))} min)`, amount: round(minutes * perMin) },
    ];
    const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
    if (subtotal < minimum) lines.push({ label: 'Minimum fare adjustment', amount: round(minimum - subtotal) });
    lines.push({ label: 'Booking fee', amount: BOOKING_FEE });
    return { ...meta, lines, total: round(lines.reduce((sum, line) => sum + line.amount, 0)) };
  });

  return { currency: CURRENCY, options };
}
