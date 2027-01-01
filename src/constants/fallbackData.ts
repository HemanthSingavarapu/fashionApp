import { BannerSlide, Category, Design } from '../types';

export const FALLBACK_BANNERS: BannerSlide[] = [
  {
    id: 'banner-1',
    badge: 'Visakhapatnam Bridal Atelier',
    title: 'Hand-Embroidered Maggam & Zardosi',
    subtitle: 'Send your unstitched pattu saree cloth. Receive a tailor-made bridal masterpiece.',
    ctaLabel: 'Explore Designs',
    ctaRoute: 'Catalogue',
    localAsset: require('../../assets/carousel/carousel4.jpg'),
    accentColor: '#D4B05E',
  },
  {
    id: 'banner-2',
    badge: 'Custom Blouse Studio',
    title: 'Design Every Cut Before You Stitch',
    subtitle: 'Preview front necklines, back cutouts, zari piping & sleeves live in real time.',
    ctaLabel: 'Open Custom Studio',
    ctaRoute: 'Studio',
    localAsset: require('../../assets/carousel/carousel2.jpg'),
    accentColor: '#E8CC6F',
  },
  {
    id: 'banner-3',
    badge: 'Zero Measurement Stress',
    title: 'Send a Sample Blouse for Exact Fit',
    subtitle: 'Our master tailors copy your best-fitting blouse with doorstep Pickup & Drop.',
    ctaLabel: 'Start Custom Order',
    ctaRoute: 'Studio',
    localAsset: require('../../assets/carousel/carousel3.jpg'),
    accentColor: '#D4AF37',
  },
  {
    id: 'banner-4',
    badge: 'Live Atelier Tracking',
    title: 'Follow Every Stitch from Cloth to Delivery',
    subtitle: 'Pay just 20% advance via UPI & watch real-time updates from our workshop.',
    ctaLabel: 'Track Your Order',
    ctaRoute: 'TrackOrder',
    localAsset: require('../../assets/carousel/track_order.jpg'),
    accentColor: '#D4B05E',
  },
];

export const FALLBACK_CATEGORIES: Category[] = [
  { id: 1, name: 'Bridal Maggam', description: 'Heavy hand-embroidered bridal maggam blouses', active: true },
  { id: 2, name: 'Aari & Zardosi', description: 'Intricate metallic zardosi & delicate aari work', active: true },
  { id: 3, name: 'Pattu Silk', description: 'Classic South Indian Kanjeevaram & temple silk cuts', active: true },
  { id: 4, name: 'Designer', description: 'Contemporary deep backs, collars & party cuts', active: true },
];

export const FALLBACK_DESIGNS: Design[] = [
  {
    id: 101,
    name: 'Bridal Heavy Maggam Work',
    price: 3800,
    categoryId: 1,
    category: FALLBACK_CATEGORIES[0],
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=900',
    description:
      'Exquisite hand-worked bridal maggam blouse featuring peacock motifs, gold zardosi threads, kundan stones, and pearl droplet edging along elbow sleeves.',
    featured: true,
    active: true,
  },
  {
    id: 102,
    name: 'Temple Silk Zari Embroidery',
    price: 1950,
    categoryId: 3,
    category: FALLBACK_CATEGORIES[2],
    imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=900',
    description:
      'Traditional South Indian pattu silk blouse with pure gold zari piping, subtle temple border sleeves, and pre-washed double cotton lining.',
    featured: true,
    active: true,
  },
  {
    id: 103,
    name: 'Royal Aari Lotus Back Cut',
    price: 2900,
    categoryId: 2,
    category: FALLBACK_CATEGORIES[1],
    imageUrl: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=900',
    description:
      'Delicate hand-guided Aari chain-stitch floral vines framing a sculpted lotus back cutout finished with handcrafted silk tassels.',
    featured: true,
    active: true,
  },
  {
    id: 104,
    name: 'Contemporary Sweetheart Minimalist',
    price: 1350,
    categoryId: 4,
    category: FALLBACK_CATEGORIES[3],
    imageUrl: 'https://images.unsplash.com/photo-1550617931-e17a7b70dce2?auto=format&fit=crop&q=80&w=900',
    description:
      'Modern sweetheart neckline with clean concealed finishing, optional padded cups, and delicate gold dori back closure.',
    featured: true,
    active: true,
  },
  {
    id: 105,
    name: 'Vizag Bridal Peacock Zardosi',
    price: 4600,
    categoryId: 1,
    category: FALLBACK_CATEGORIES[0],
    imageUrl: 'https://images.unsplash.com/photo-1605763240000-7e93b172d754?auto=format&fit=crop&q=80&w=900',
    description:
      'Signature Vizag wedding blouse embroidered with twin royal peacocks, antique dabka work, beads, and custom latkans tailored to your exact fit.',
    featured: true,
    active: true,
  },
  {
    id: 106,
    name: 'Classic Elbow Pattu Piping',
    price: 1150,
    categoryId: 3,
    category: FALLBACK_CATEGORIES[2],
    imageUrl: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?auto=format&fit=crop&q=80&w=900',
    description:
      'Everyday festive Kanjeevaram silk blouse with crisp elbow sleeves highlighting your saree border and signature gold zari piping.',
    featured: false,
    active: true,
  },
];

export const HOME_FAQS = [
  {
    q: 'How does doorstep Pickup & Drop work?',
    a: 'Select Pickup & Drop during checkout and pick a convenient time window. Our valet collects your unstitched saree cloth (and optional sample blouse) in a tamper-proof pouch and delivers your stitched blouse back home.',
  },
  {
    q: 'Do I have to measure myself?',
    a: 'Not at all! You can load saved measurements, enter new ones using our illustrated guide, or simply choose "Send Sample Blouse for Fit" so our tailors replicate the exact fit of your favorite blouse.',
  },
  {
    q: 'How does the 20% Advance UPI payment work?',
    a: 'Scan the UPI QR (or pay to our UPI ID), complete the payment in GPay/PhonePe/Paytm, and submit your 12-digit UTR reference. Our boutique verifies it in the Admin Portal and moves your order straight into tailoring.',
  },
  {
    q: 'How much blouse cloth should I send?',
    a: 'Short sleeves need 0.75–0.85m, elbow sleeves 0.85–1.0m, and full sleeves or heavy bridal embroidery 1.0–1.25m. Use our Fabric Calculator on the Home screen for an exact estimate.',
  },
  {
    q: 'What if an alteration is needed after delivery?',
    a: 'Every order includes our Perfect Fit Guarantee. Message us on WhatsApp within 7 days of delivery for complimentary fitting adjustments.',
  },
];
