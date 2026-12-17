import { carSvg } from '../lib/categories';
import type { CategoryId } from '../types';

export function CarBadge({ category, width = 18 }: { category: CategoryId; width?: number }) {
  return <span className="car-badge" dangerouslySetInnerHTML={{ __html: carSvg(category, width) }} />;
}
