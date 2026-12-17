export const beforeAfterCategories = [
  'Residential',
  'Living Room',
  'Bedroom',
  'Hotel',
  'Office',
  'Commercial Space',
] as const;

export type BeforeAfterCategory = (typeof beforeAfterCategories)[number];

export interface BeforeAfterProject {
  id: string;
  title: string;
  categories: BeforeAfterCategory[];
  description: string;
  location?: string;
  carpetType?: string;
  beforeImage: string | null;
  afterImage: string;
  beforeNote?: string;
  isDemo?: boolean;
}

export const beforeAfterProjects: BeforeAfterProject[] = [
  {
    id: 'corporate-office-flooring',
    title: 'Corporate Office Flooring',
    categories: ['Office', 'Commercial Space'],
    description:
      'Carpet tile installation for a modern office workspace. The completed installation is shown; a verified pre-installation photograph is not currently available.',
    location: 'Noida, India',
    carpetType: 'Carpet tile',
    beforeImage: null,
    afterImage: '/serviceImg/company.jpeg',
    beforeNote: 'Before photo not available',
  },
  {
    id: 'residential-living-room-demo',
    title: 'Residential living room · visual demo',
    categories: ['Residential', 'Living Room'],
    description:
      'Illustrative interior image for demonstrating the comparison controls. This is not a Krishna Enterprises project or a verified before-and-after set.',
    beforeImage: null,
    afterImage: '/productImg/slider2.jpg',
    beforeNote: 'Sample visual — no before photo',
    isDemo: true,
  },
  {
    id: 'hotel-carpet-demo',
    title: 'Hotel carpet · visual demo',
    categories: ['Hotel'],
    description:
      'Illustrative hotel carpet image for demonstrating the gallery. This is not a Krishna Enterprises project or a verified before-and-after set.',
    beforeImage: null,
    afterImage: '/productImg/hotel carpet 2.jpeg',
    beforeNote: 'Sample visual — no before photo',
    isDemo: true,
  },
];
