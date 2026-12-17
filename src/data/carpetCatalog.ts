import { productsData } from './productData.js';

export type CarpetSpaceCategory =
  | 'All Carpets'
  | 'Residential & Luxury'
  | 'Office & Commercial'
  | 'Hospitality & Events';

export interface CarpetItem {
  id: number;
  name: string;
  rawCategory: string;
  spaceCategories: Exclude<CarpetSpaceCategory, 'All Carpets'>[];
  description: string;
  features: string[];
  priceRange: string;
  images: string[];
  defaultFitMode: 'wall-to-wall' | 'area-rug';
}

export interface SampleRoomPreset {
  id: string;
  label: string;
  roomType: string;
  src: string;
  /** Default perspective quad [TL, TR, BR, BL] in normalized 0..1 coordinates */
  suggestedQuad: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ];
}

export const CARPET_CATEGORIES: CarpetSpaceCategory[] = [
  'All Carpets',
  'Residential & Luxury',
  'Office & Commercial',
  'Hospitality & Events',
];

export type SwatchQuad = [
  { x: number; y: number },
  { x: number; y: number },
  { x: number; y: number },
  { x: number; y: number },
];

/**
 * Verified perspective quads [TL, TR, BR, BL] isolating pure carpet regions
 * from showroom/installation photos so walls, sofas, candles, and labels
 * are never mapped onto the customer's floor.
 */
export const CARPET_SWATCH_QUADS: Record<string, SwatchQuad> = {
  '/productImg/Tile Carpet 3.jpeg': [
    { x: 0.14, y: 0.50 },
    { x: 0.86, y: 0.50 },
    { x: 0.98, y: 0.90 },
    { x: 0.02, y: 0.90 },
  ],
  '/productImg/Tile Carpet 2.jpeg': [
    { x: 0.24, y: 0.46 },
    { x: 0.74, y: 0.46 },
    { x: 0.92, y: 0.96 },
    { x: 0.08, y: 0.96 },
  ],
  '/productImg/Tile Carpet 1.jpeg': [
    { x: 0.36, y: 0.56 },
    { x: 0.65, y: 0.56 },
    { x: 0.78, y: 0.98 },
    { x: 0.22, y: 0.98 },
  ],
  '/productImg/Tile Carpet.jpeg': [
    { x: 0.52, y: 0.56 },
    { x: 0.98, y: 0.56 },
    { x: 0.98, y: 0.91 },
    { x: 0.44, y: 0.91 },
  ],
  '/productImg/oll Carpet.jpeg': [
    { x: 0.02, y: 0.36 },
    { x: 0.84, y: 0.36 },
    { x: 0.92, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
  '/productImg/oll Carpet1.jpeg': [
    { x: 0.28, y: 0.52 },
    { x: 0.72, y: 0.52 },
    { x: 0.82, y: 0.95 },
    { x: 0.16, y: 0.95 },
  ],
  '/productImg/nylon carpet 1.jpeg': [
    { x: 0.02, y: 0.02 },
    { x: 0.98, y: 0.02 },
    { x: 0.98, y: 0.84 },
    { x: 0.02, y: 0.84 },
  ],
  '/productImg/nylon carpet 2.jpeg': [
    { x: 0.24, y: 0.54 },
    { x: 0.76, y: 0.54 },
    { x: 0.96, y: 0.98 },
    { x: 0.04, y: 0.98 },
  ],
  '/productImg/nylon carpet 3.jpeg': [
    { x: 0.22, y: 0.50 },
    { x: 0.78, y: 0.50 },
    { x: 0.96, y: 0.98 },
    { x: 0.04, y: 0.98 },
  ],
  '/productImg/Axminister Carpet 2.jpeg': [
    { x: 0.10, y: 0.75 },
    { x: 0.90, y: 0.75 },
    { x: 0.98, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
  '/productImg/axminister Carpet.jpeg': [
    { x: 0.26, y: 0.62 },
    { x: 0.74, y: 0.62 },
    { x: 0.96, y: 0.98 },
    { x: 0.04, y: 0.98 },
  ],
  '/productImg/Axminister Carpet 4.jpeg': [
    { x: 0.22, y: 0.56 },
    { x: 0.78, y: 0.56 },
    { x: 0.98, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
  '/productImg/Axminister Carpet 3.jpeg': [
    { x: 0.18, y: 0.62 },
    { x: 0.82, y: 0.62 },
    { x: 0.98, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
  '/productImg/hand tufted.jpeg': [
    { x: 0.20, y: 0.34 },
    { x: 0.82, y: 0.34 },
    { x: 0.90, y: 0.86 },
    { x: 0.12, y: 0.86 },
  ],
  '/productImg/hand tufted1.jpeg': [
    { x: 0.34, y: 0.74 },
    { x: 0.72, y: 0.74 },
    { x: 0.84, y: 0.98 },
    { x: 0.20, y: 0.98 },
  ],
  '/productImg/hotel carpet 1.jpeg': [
    { x: 0.24, y: 0.48 },
    { x: 0.76, y: 0.48 },
    { x: 0.94, y: 0.98 },
    { x: 0.06, y: 0.98 },
  ],
  '/productImg/hotel carpet 2 (2).jpeg': [
    { x: 0.08, y: 0.65 },
    { x: 0.74, y: 0.65 },
    { x: 0.82, y: 0.92 },
    { x: 0.04, y: 0.92 },
  ],
  '/productImg/hotel carpet 2.jpeg': [
    { x: 0.18, y: 0.50 },
    { x: 0.82, y: 0.50 },
    { x: 0.86, y: 0.92 },
    { x: 0.04, y: 0.92 },
  ],
  '/productImg/Cinema Hall Carpet (1).jpeg': [
    { x: 0.04, y: 0.74 },
    { x: 0.96, y: 0.74 },
    { x: 0.98, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
  '/productImg/Cinema Hall Carpet (2).jpeg': [
    { x: 0.52, y: 0.60 },
    { x: 0.88, y: 0.60 },
    { x: 0.98, y: 0.98 },
    { x: 0.22, y: 0.98 },
  ],
  '/productImg/Cinema Hall Carpet (3).jpeg': [
    { x: 0.46, y: 0.68 },
    { x: 0.80, y: 0.68 },
    { x: 0.82, y: 0.98 },
    { x: 0.16, y: 0.98 },
  ],
  '/productImg/Cinema Hall Carpet (4).jpeg': [
    { x: 0.02, y: 0.82 },
    { x: 0.34, y: 0.82 },
    { x: 0.48, y: 0.98 },
    { x: 0.02, y: 0.98 },
  ],
};

const IMAGE_PATH_CORRECTIONS: Record<string, string> = {
  '/productImg/Axminister Carpet.jpeg': '/productImg/axminister Carpet.jpeg',
};

function normalizeProductImages(images: string[] = []): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const rawPath of images) {
    const corrected = IMAGE_PATH_CORRECTIONS[rawPath] ?? rawPath;
    if (!seen.has(corrected)) {
      seen.add(corrected);
      normalized.push(corrected);
    }
  }

  return normalized;
}

function classifySpaceCategories(
  name: string,
  features: string[],
  description: string,
): Exclude<CarpetSpaceCategory, 'All Carpets'>[] {
  const haystack = `${name} ${features.join(' ')} ${description}`.toLowerCase();
  const categories: Exclude<CarpetSpaceCategory, 'All Carpets'>[] = [];

  if (/(home|living|villa|residential|hand tufted|roll carpet)/.test(haystack)) {
    categories.push('Residential & Luxury');
  }
  if (/(office|workspace|commercial|tile)/.test(haystack)) {
    categories.push('Office & Commercial');
  }
  if (/(hotel|banquet|event|cinema|theatre|corridor|hospitality|axmin)/.test(haystack)) {
    categories.push('Hospitality & Events');
  }

  return categories.length > 0 ? categories : ['Residential & Luxury'];
}

function formatCarpetDisplayName(name: string): string {
  if (name === 'Axmin ster Carpet') return 'Axminster Carpet';
  if (name === 'Tile carpet') return 'Tile Carpet';
  if (name === 'Roll carpet') return 'Roll Carpet';
  if (name === 'Hand tufted carpet') return 'Hand Tufted Carpet';
  if (name === 'Hotel carpet') return 'Hotel Carpet';
  return name;
}

export const carpetCatalog: CarpetItem[] = productsData
  .filter((item) => item.category === 'Carpet')
  .map((item) => {
    const features = Array.isArray(item.features) ? item.features : [];
    const name = formatCarpetDisplayName(item.name);
    return {
      id: item.id,
      name,
      rawCategory: item.category,
      spaceCategories: classifySpaceCategories(name, features, item.description || ''),
      description: item.description || '',
      features,
      priceRange: item.priceRange || '',
      images: normalizeProductImages(item.images),
      defaultFitMode: item.id === 5 ? 'area-rug' : 'wall-to-wall',
    };
  });

export const SAMPLE_ROOM_PRESETS: SampleRoomPreset[] = [
  {
    id: 'living-room',
    label: 'Sunlit Living Room',
    roomType: 'Residential',
    src: '/productImg/slider1.jpg',
    suggestedQuad: [
      { x: 0.25, y: 0.64 },
      { x: 0.78, y: 0.64 },
      { x: 0.94, y: 0.93 },
      { x: 0.08, y: 0.93 },
    ],
  },
  {
    id: 'timber-hall',
    label: 'Open Hallway',
    roomType: 'Residential / Lounge',
    src: '/serviceImg/woodenhall.jpeg',
    suggestedQuad: [
      { x: 0.22, y: 0.61 },
      { x: 0.79, y: 0.61 },
      { x: 0.96, y: 0.95 },
      { x: 0.05, y: 0.95 },
    ],
  },
  {
    id: 'corporate-office',
    label: 'Modern Workspace',
    roomType: 'Office',
    src: '/serviceImg/company.jpeg',
    suggestedQuad: [
      { x: 0.2, y: 0.63 },
      { x: 0.82, y: 0.63 },
      { x: 0.96, y: 0.94 },
      { x: 0.06, y: 0.94 },
    ],
  },
  {
    id: 'bedroom-suite',
    label: 'Interior Room',
    roomType: 'Bedroom / Suite',
    src: '/serviceImg/room2.jpeg',
    suggestedQuad: [
      { x: 0.2, y: 0.63 },
      { x: 0.8, y: 0.63 },
      { x: 0.94, y: 0.94 },
      { x: 0.06, y: 0.94 },
    ],
  },
];
