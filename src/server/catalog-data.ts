// The Quantum range: the source the database is seeded from.
// Images come from the render pipeline in /render: /products/<render>-<finish>-<view>.webp
import type { Highlight, ProductOption } from './db/schema';

export type SeedVariant = { options: Record<string, string>; stock: number };
export type SeedProduct = {
  slug: string;
  code: string;
  name: string;
  category: 'audio' | 'input' | 'desk' | 'power';
  render: string;
  views: Record<string, string[]>; // finish -> views, first is the hero
  tagline: string;
  description: string;
  priceCents: number;
  options: ProductOption[];
  specs: [string, string][];
  inTheBox: string[];
  highlights: Highlight[];
  variants: SeedVariant[];
};

export const CATEGORIES = [
  { slug: 'audio', label: 'Audio', blurb: 'Headphones and speakers tuned for long listening.' },
  { slug: 'input', label: 'Input', blurb: 'A keyboard and mouse built from metal and steel.' },
  { slug: 'desk', label: 'Desk', blurb: 'Light and lift for the space you work in.' },
  { slug: 'power', label: 'Power', blurb: 'Ports and charge, wherever you sit down.' },
] as const;

const finish = (values: [string, string, string][]): ProductOption => ({
  key: 'finish',
  label: 'Finish',
  values: values.map(([value, label, swatch]) => ({ value, label, swatch })),
});

export const CATALOG: SeedProduct[] = [
  {
    slug: 'q1-headphones',
    code: 'Q1',
    name: 'Headphones',
    category: 'audio',
    render: 'headphones',
    views: { graphite: ['hero', 'side'], silver: ['hero', 'side'], sand: ['hero', 'side'] },
    tagline: 'Over-ear headphones that tune out the room.',
    description:
      'Adaptive noise cancelling, 40 mm beryllium-coated drivers and memory-foam cushions wrapped in soft protein leather. Forty hours on a charge, and ten minutes on USB-C gives you five more.',
    priceCents: 34900,
    options: [finish([['graphite', 'Graphite', '#2f3034'], ['silver', 'Silver', '#d6d5d1'], ['sand', 'Sand', '#cdbfa7']])],
    specs: [
      ['Drivers', '40 mm dynamic, beryllium-coated'],
      ['Noise cancelling', 'Adaptive, six microphones'],
      ['Battery', '40 hours with noise cancelling on'],
      ['Charging', 'USB-C, 10 minutes for 5 hours'],
      ['Bluetooth', '5.4 with multipoint'],
      ['Codecs', 'AAC, LDAC'],
      ['Weight', '268 g'],
    ],
    inTheBox: ['Q1 headphones', 'Felt carry case', 'USB-C cable, 1 m', '3.5 mm audio cable'],
    highlights: [
      { title: 'Quiet when you want it', body: 'Six microphones sample the room 50,000 times a second and cancel the hum of fans, traffic and conversation.' },
      { title: 'Made to be repaired', body: 'The cushions and band pad attach with magnets. When they wear, swap them in seconds.' },
      { title: 'Light enough for a full day', body: 'At 268 g, with the weight spread across a wide band and cushions that keep their shape.' },
    ],
    variants: [
      { options: { finish: 'graphite' }, stock: 18 },
      { options: { finish: 'silver' }, stock: 11 },
      { options: { finish: 'sand' }, stock: 6 },
    ],
  },
  {
    slug: 's2-speaker',
    code: 'S2',
    name: 'Speaker',
    category: 'audio',
    render: 'speaker',
    views: { charcoal: ['hero', 'top'], sand: ['hero', 'top'] },
    tagline: 'Fills the room from a knit-wrapped column.',
    description:
      'A 4-inch woofer and two tweeters, tuned to sound balanced from anywhere in the room. Swipe the top to change the volume; the light ring shows where you are, then fades out.',
    priceCents: 22900,
    options: [finish([['charcoal', 'Charcoal', '#2a2a2d'], ['sand', 'Sand', '#b9ac96']])],
    specs: [
      ['Drivers', 'One 4" woofer, two 0.8" tweeters'],
      ['Amplification', '60 W class D'],
      ['Wireless', 'Wi-Fi 6, Bluetooth 5.4, AirPlay 2, Spotify Connect'],
      ['Controls', 'Touch top with light ring'],
      ['Size', '104 mm wide, 160 mm tall'],
      ['Weight', '1.6 kg'],
    ],
    inTheBox: ['S2 speaker', 'Braided power cable, 1.8 m'],
    highlights: [
      { title: 'Tuned to your room', body: 'At setup, S2 plays a short sweep, measures the room and adjusts its tuning to match.' },
      { title: 'A light that only shows up when needed', body: 'The ring brightens with the volume as you swipe and dims to nothing once you stop.' },
      { title: 'Better in pairs', body: 'Link two S2 speakers in the app and they play as a left and right stereo pair.' },
    ],
    variants: [
      { options: { finish: 'charcoal' }, stock: 14 },
      { options: { finish: 'sand' }, stock: 9 },
    ],
  },
  {
    slug: 'k75-keyboard',
    code: 'K75',
    name: 'Keyboard',
    category: 'input',
    render: 'keyboard',
    views: { graphite: ['hero', 'top', 'detail'], silver: ['hero', 'top'] },
    tagline: 'A 75% aluminium keyboard with a knob where you want one.',
    description:
      'A machined aluminium case, a gasket-mounted plate and blank double-shot PBT keycaps. Choose linear switches for a smooth press or tactile for a clear bump. Use it wired, or over Bluetooth with up to three devices.',
    priceCents: 21900,
    options: [
      finish([['graphite', 'Graphite', '#55575c'], ['silver', 'Silver', '#c6c7ca']]),
      { key: 'switch', label: 'Switches', values: [{ value: 'linear', label: 'Linear' }, { value: 'tactile', label: 'Tactile' }] },
    ],
    specs: [
      ['Layout', '75%, 84 keys'],
      ['Case', '6063 aluminium, anodized'],
      ['Mounting', 'Gasket'],
      ['Switches', 'Hot-swappable, 5-pin'],
      ['Keycaps', 'Double-shot PBT, blank'],
      ['Connection', 'USB-C, Bluetooth 5.1 with 3 devices'],
      ['Battery', '4,000 mAh'],
      ['Weight', '1.9 kg'],
    ],
    inTheBox: ['K75 keyboard', 'Braided USB-C cable', 'Keycap and switch puller'],
    highlights: [
      { title: 'A deep, quiet sound', body: 'Two layers of foam and a gasket-mounted plate take the ping out of every press.' },
      { title: 'Swap switches without soldering', body: 'Pull a switch out with the included tool and press another in.' },
      { title: 'A knob for what you do most', body: 'It controls volume out of the box. Remap it to scroll, zoom or brush size.' },
    ],
    variants: [
      { options: { finish: 'graphite', switch: 'linear' }, stock: 15 },
      { options: { finish: 'graphite', switch: 'tactile' }, stock: 10 },
      { options: { finish: 'silver', switch: 'linear' }, stock: 7 },
      { options: { finish: 'silver', switch: 'tactile' }, stock: 3 },
    ],
  },
  {
    slug: 'm3-mouse',
    code: 'M3',
    name: 'Mouse',
    category: 'input',
    render: 'mouse',
    views: { graphite: ['hero', 'top'], white: ['hero', 'top'] },
    tagline: 'One seamless shell and a steel scroll wheel.',
    description:
      'A single shell with no seams to collect dust. The steel wheel switches between clicking steps and free spin with one press. It lasts about 70 days on a charge.',
    priceCents: 9900,
    options: [finish([['graphite', 'Graphite', '#2c2c2f'], ['white', 'White', '#e9e7e2']])],
    specs: [
      ['Sensor', 'Optical, 8,000 DPI'],
      ['Scroll wheel', 'Steel, stepped or free spin'],
      ['Battery', 'About 70 days, USB-C'],
      ['Connection', 'Bluetooth 5.3 or 2.4 GHz receiver'],
      ['Weight', '92 g'],
      ['Size', '118 × 62 × 35 mm'],
    ],
    inTheBox: ['M3 mouse', 'USB-C receiver', 'USB-C cable'],
    highlights: [
      { title: 'Clicks without seams', body: 'Presses are sensed through the shell, so there are no gaps to wear loose.' },
      { title: 'A wheel with weight to it', body: 'Let it spin through long documents, then click it back into steps for precise work.' },
      { title: 'Tracks on glass', body: 'The sensor works on glass and glossy desks, no pad needed.' },
    ],
    variants: [
      { options: { finish: 'graphite' }, stock: 24 },
      { options: { finish: 'white' }, stock: 19 },
    ],
  },
  {
    slug: 'l4-desk-lamp',
    code: 'L4',
    name: 'Desk lamp',
    category: 'desk',
    render: 'lamp',
    views: { black: ['hero', 'detail'], aluminium: ['hero', 'detail'] },
    tagline: 'Lights the desk, not your screen.',
    description:
      'A linear LED bar throws light forward onto the desk and away from your monitor, so there is no glare. Tap the base to dim; hold it to move from warm to cool light.',
    priceCents: 18900,
    options: [finish([['black', 'Black', '#232325'], ['aluminium', 'Aluminium', '#c3c4c7']])],
    specs: [
      ['Light', 'LED, 90 CRI'],
      ['Brightness', '1,000 lumens'],
      ['Colour temperature', '2,700 to 6,500 K'],
      ['Controls', 'Touch dimmer on the base'],
      ['Reach', '40 cm'],
      ['Height', '34 cm'],
      ['Power', '12 W over USB-C'],
    ],
    inTheBox: ['L4 lamp', '30 W USB-C power adapter', 'USB-C cable, 2 m'],
    highlights: [
      { title: 'No glare on your monitor', body: 'The beam is shaped into a rectangle that stops at the edge of the desk.' },
      { title: 'Colours you can trust', body: 'A 90 CRI light source keeps paper, swatches and skin tones true.' },
      { title: 'Warmer in the evening', body: 'Turn on daylight mode and the light warms gradually as the day ends.' },
    ],
    variants: [
      { options: { finish: 'black' }, stock: 9 },
      { options: { finish: 'aluminium' }, stock: 7 },
    ],
  },
  {
    slug: 'r12-laptop-stand',
    code: 'R12',
    name: 'Laptop stand',
    category: 'desk',
    render: 'stand',
    views: { silver: ['hero', 'side'], graphite: ['hero', 'side'] },
    tagline: 'Lifts your screen 12 cm and stays out of the way.',
    description:
      'Two machined legs and one aluminium deck tilt your laptop to 16 degrees, bringing the screen closer to eye level. Silicone strips hold it in place while air flows underneath.',
    priceCents: 8900,
    options: [finish([['silver', 'Silver', '#c7c8cb'], ['graphite', 'Graphite', '#56585d']])],
    specs: [
      ['Material', '6061 aluminium, anodized'],
      ['Angle', '16°'],
      ['Lift', '12 cm at the back'],
      ['Fits', 'Laptops from 11 to 16 inches'],
      ['Load', 'Up to 10 kg'],
      ['Weight', '1.1 kg'],
    ],
    inTheBox: ['R12 stand', 'Microfibre cloth'],
    highlights: [
      { title: 'Sit up straighter', body: 'Lifting the screen 12 cm brings its top edge closer to your eye line.' },
      { title: 'A cooler laptop', body: 'The open frame lets air reach the underside of your laptop.' },
      { title: 'No wobble', body: 'Machined from solid aluminium rather than bent sheet, so it stays put while you type.' },
    ],
    variants: [
      { options: { finish: 'silver' }, stock: 22 },
      { options: { finish: 'graphite' }, stock: 16 },
    ],
  },
  {
    slug: 'h8-usb-c-hub',
    code: 'H8',
    name: 'USB-C hub',
    category: 'power',
    render: 'hub',
    views: { graphite: ['hero', 'front'], silver: ['hero', 'front'] },
    tagline: 'Eight ports from one cable.',
    description:
      '4K HDMI, two USB-C, two USB-A and both card readers in an aluminium bar that lies flat under your screen. 100 W passthrough charging keeps your laptop topped up while you work.',
    priceCents: 7900,
    options: [finish([['graphite', 'Graphite', '#5a5c61'], ['silver', 'Silver', '#c6c7ca']])],
    specs: [
      ['Ports', '2 × USB-C 10 Gbps, 2 × USB-A 10 Gbps, HDMI 4K 60 Hz, SD, microSD'],
      ['Charging', '100 W passthrough'],
      ['Cable', 'Braided, 50 cm'],
      ['Material', 'Aluminium'],
      ['Size', '124 × 44 × 16 mm'],
    ],
    inTheBox: ['H8 hub'],
    highlights: [
      { title: 'One cable to your laptop', body: 'Display, drives, cards and power all arrive through a single USB-C connection.' },
      { title: 'Runs cool', body: 'The aluminium body draws heat away, so it stays comfortable to touch under load.' },
      { title: 'A braided cable that lasts', body: 'Tested to 20,000 bends without fraying.' },
    ],
    variants: [
      { options: { finish: 'graphite' }, stock: 30 },
      { options: { finish: 'silver' }, stock: 18 },
    ],
  },
  {
    slug: 'p20-power-bank',
    code: 'P20',
    name: 'Power bank',
    category: 'power',
    render: 'powerbank',
    views: { graphite: ['hero', 'end'], sand: ['hero', 'end'] },
    tagline: '20,000 mAh, and it charges a laptop at 65 W.',
    description:
      'Enough for a laptop top-up or four phone charges. The two USB-C ports share 65 W, and the USB-A port handles everything else. Four lights show how much charge is left.',
    priceCents: 11900,
    options: [finish([['graphite', 'Graphite', '#2e2e31'], ['sand', 'Sand', '#cdbfa7']])],
    specs: [
      ['Capacity', '20,000 mAh, 72 Wh'],
      ['Output', '65 W USB-C, 18 W USB-A'],
      ['Recharge', '65 W USB-C, full in 1.5 hours'],
      ['Ports', '2 × USB-C, 1 × USB-A'],
      ['Weight', '410 g'],
      ['Flights', 'Allowed in cabin baggage (under 100 Wh)'],
    ],
    inTheBox: ['P20 power bank', 'USB-C cable, 50 cm', 'Felt pouch'],
    highlights: [
      { title: 'Laptop-grade power', body: '65 W is enough to charge most 14-inch laptops at full speed.' },
      { title: 'Charge two things at once', body: 'Power is shared automatically between the ports in use.' },
      { title: 'Allowed on planes', body: 'At 72 Wh, it is under the 100 Wh airline limit for cabin baggage.' },
    ],
    variants: [
      { options: { finish: 'graphite' }, stock: 12 },
      { options: { finish: 'sand' }, stock: 5 },
    ],
  },
];
