import { offsetPoint } from '../lib/geo';
import type { Driver, LatLng } from '../types';
import { CATEGORIES } from './pricing';

const FIRST_NAMES = ['Ivan', 'Marta', 'Luka', 'Ana', 'Petar', 'Nina', 'Tomislav', 'Eva', 'Marko', 'Lana', 'Josip', 'Sara', 'Filip', 'Maja', 'Dario', 'Iva'];
const LAST_INITIALS = 'BDGHJKLMNPRSTVZ';
const PLATE_LETTERS = 'ABCDEFGHJKLMNPRSTUVZ';

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;
const letter = (alphabet: string) => alphabet[Math.floor(Math.random() * alphabet.length)];

/** Scatters demo drivers around a point, roughly uniformly over a 200 m – 1.4 km disc. */
export function generateDrivers(center: LatLng, perCategory: number): Driver[] {
  return CATEGORIES.flatMap((category) =>
    Array.from({ length: perCategory }, (): Driver => {
      const point = offsetPoint(center, Math.random() * 360, 200 + Math.sqrt(Math.random()) * 1200);
      return {
        id: crypto.randomUUID(),
        name: `${pick(FIRST_NAMES)} ${letter(LAST_INITIALS)}.`,
        rating: Math.round((4.6 + Math.random() * 0.4) * 100) / 100,
        trips: 120 + Math.floor(Math.random() * 4800),
        plate: `ZG ${1000 + Math.floor(Math.random() * 9000)} ${letter(PLATE_LETTERS)}${letter(PLATE_LETTERS)}`,
        vehicle: category.vehicle,
        category: category.id,
        ...point,
        heading: Math.floor(Math.random() * 4) * 90 + Math.random() * 12 - 6,
      };
    }),
  );
}
