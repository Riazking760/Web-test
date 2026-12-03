import type { ProductConfig, Review, StorefrontPublicData } from '../types/store';

export const DEFAULT_PRODUCT: ProductConfig = {
  brandName: 'Ámbar',
  productName: 'Ámbar Serum',
  productTagline: 'Vitamin C Serum · 30 ml',
  heroImageUrl: undefined,
  heroHeadline: 'A brightening serum for dark spots and dullness',
  heroSubcopy:
    'Cold-pressed Sicilian blood orange stabilized with 15% L-Ascorbic Acid and ferulic antioxidants.',
  storyOrangeHeadline: 'Blood orange, in a dropper.',
  storyOrangeCopy:
    'Harvested at peak winter ripeness near Mount Etna, every golden drop delivers bio-available Vitamin C to visibly awaken uneven skin tone.',
  storyMacroHeadline: 'Dark spots. Uneven tone.',
  storyMacroCopy:
    'Targeted cellular radiance helps dissolve stubborn post-blemish marks and sun spots without stinging or stickiness.',
  storyApplyHeadline: 'Two or three drops. Smooth them in.',
  storyResultHeadline: 'Spots fade. Tone evens out.',
  storyResultCopy:
    'In a 14-day clinical panel, 94% showed brighter clarity and visibly softer dark spots with zero barrier disruption.',
  currency: '$',
  freeShippingThreshold: 75,
  shippingFee: 8,
  announcementText: '',
  announcementVisible: false,
  themeAccent: 'blood-orange',
  specs: [
    {
      label: 'Key Actives',
      value: '15% L-Ascorbic Acid · Sicilian Blood Orange · Ferulic Acid',
    },
    {
      label: 'Skin Concerns',
      value: 'Dark Spots · Post-Acne Marks · Dullness · Uneven Tone',
    },
    {
      label: 'Texture',
      value: 'Weightless Amber Elixir · Fast Absorbing · Non-Comedogenic',
    },
    {
      label: 'Origin',
      value: 'Cold-Pressed Botanical Extract · Catania, Sicily',
    },
  ],
  clinicalPillars: [
    {
      title: 'Evens tone',
      metric: '94% brighter clarity in 14 days',
      description:
        'Stabilized L-Ascorbic Acid interrupts excess melanin transfer while brightening existing dark spots.',
    },
    {
      title: 'Cold-pressed pure',
      metric: '15% clinical Vitamin C potency',
      description:
        'Unheated Sicilian blood orange bioflavonoids shield the formula from oxidation down to the final drop.',
    },
    {
      title: '24h barrier glow',
      metric: '+38% surface hydration retention',
      description:
        'Micro-weight hyaluronic complex locks in a luminous glass-skin finish without oiliness.',
    },
  ],
  variants: [
    {
      id: 'var-30ml',
      label: 'Standard Dropper',
      volume: '30 ml',
      price: 68,
      stock: 42,
      sku: 'AMB-VC-30',
      note: '60-day supply',
    },
    {
      id: 'var-50ml',
      label: 'Atelier Reserve',
      volume: '50 ml',
      price: 98,
      stock: 28,
      sku: 'AMB-VC-50',
      note: '100-day supply',
    },
    {
      id: 'var-duo',
      label: 'Refill Duo',
      volume: '2 × 30 ml',
      price: 118,
      stock: 16,
      sku: 'AMB-VC-DUO',
      note: 'Save $18',
    },
  ],
  socialLinks: [],
};

export const DEFAULT_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    author: 'Elena Castellanos',
    location: 'Madrid, ES',
    skinType: 'Combination · Hyperpigmentation',
    rating: 5,
    headline: 'Faded two years of stubborn sun spots in three weeks',
    body: 'Most Vitamin C serums turn orange on my shelf or sting around my nose. Ámbar absorbs like silk in five seconds and left my cheekbones noticeably clearer before I finished half the bottle.',
    verified: true,
    visible: true,
    createdAt: '2026-10-18T10:30:00.000Z',
  },
  {
    id: 'rev-2',
    author: 'Nadia Chowdhury',
    location: 'London, UK',
    skinType: 'Sensitive · Post-Acne Marks',
    rating: 5,
    headline: 'Zero irritation and an immediate lit-from-within finish',
    body: 'Two drops after misting is all I need. The subtle blood orange aroma is completely natural and my post-blemish marks faded twice as fast as with niacinamide alone.',
    verified: true,
    visible: true,
    createdAt: '2026-11-02T14:15:00.000Z',
  },
  {
    id: 'rev-3',
    author: 'Sora Takahashi',
    location: 'Tokyo, JP',
    skinType: 'Dry · Dullness',
    rating: 5,
    headline: 'The texture feels like liquid amber rather than sticky water',
    body: 'Sits seamlessly underneath sunscreen and makeup without pilling. My morning complexion looks rested even after long studio hours.',
    verified: true,
    visible: true,
    createdAt: '2026-11-19T08:45:00.000Z',
  },
];

export const DEFAULT_PUBLIC_STOREFRONT: StorefrontPublicData = {
  product: DEFAULT_PRODUCT,
  catalogProducts: [],
  reviews: DEFAULT_REVIEWS,
};
