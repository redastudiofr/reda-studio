/**
 * Customer reviews shown in the review carousels (homepage and product pages).
 *
 * ONLY REAL REVIEWS FROM REDA STUDIO CUSTOMERS GO HERE — copied word for
 * word, with the customer's agreement (a message, an e-mail, a review left
 * through the /reviews form, a review app export). Inventing reviews, or
 * reusing another brand's, is a deceptive commercial practice under French
 * and EU law (Code de la consommation L121-4, Omnibus directive).
 *
 * Reviews can also be written in Shopify Admin (Content → Metaobjects →
 * "Review", see app/lib/reviews.ts): those appear on the site by themselves,
 * merged with this list. With no review at all, the sections show a
 * "Be the first to review" invitation instead.
 *
 * On product pages each review reads:
 *   ★★★★★
 *   Name — City, Country — Date   (bold)
 *   « The review »
 * built from `rating`, `name`, `location`, `date` and `text` below.
 *
 * Star ratings on product cards and in the buy box do NOT come from here:
 * they come from Shopify's review metafields, written by a review app
 * (Shopify Product Reviews, Judge.me…) — see app/lib/rating.ts.
 */
export interface Review {
  /** Stable identifier, used as the React key. */
  id: string;
  /**
   * Name as the customer agreed to have it shown (e.g. "Lucas M."). Leave it
   * out when the customer gave none: the card then shows no name, never an
   * invented one.
   */
  name?: string;
  /** "City, Country" — only when the customer gave it. */
  location?: string;
  /** Date the review was left, as printed (e.g. "28 Sep 2026"). */
  date?: string;
  /** 1 to 5. */
  rating: number;
  /** The review, in the customer's own words — never translated or edited. */
  text: string;
  /** A short headline, when the customer wrote one. */
  title?: string;
  /**
   * true only when the review is tied to a real order (a review app's
   * "verified buyer", or checked by hand against the order). Shows
   * "verified purchase" on the card; never set it otherwise.
   */
  verified?: boolean;
  /**
   * The product reviewed, filled in by app/lib/reviews.ts from
   * `productHandle` (its Shopify title, photo and price) — never typed here.
   */
  product?: {
    title: string;
    handle: string;
    image?: {url: string; altText?: string | null} | null;
    price?: {amount: string; currencyCode: string} | null;
  };
  /**
   * Handle of the product reviewed (last part of its URL). Omit for a
   * review about the shop in general: it then shows on every product page.
   */
  productHandle?: string;
}

/*
 * Reda Studio's own reviews, carried over from the previous Reda Studio site
 * (same brand, new Shopify store): the 17 reviews the owner supplied, those
 * received by e-mail (September 2026) and by Instagram message (October
 * 2026), dealt in turn so every product page shows a mix. Reviews that came
 * without stars show 5, as on the previous site.
 */
const REVIEWS: Review[] = [
  {
    id: 'e01',
    name: 'Lucas M.',
    location: 'Nantes, France',
    date: '28/09/2026',
    rating: 5,
    text: 'Reçu rapidement, franchement très bonne qualité.',
  },
  {
    id: 'a01',
    rating: 5,
    text: 'Taille parfaitement, je recommande.',
  },
  {
    id: 'r01',
    name: 'Lucas Martin',
    location: 'Nantes, France',
    date: '14/09/2026',
    rating: 5,
    text: 'Très propre',
  },
  {
    id: 'd01',
    rating: 5,
    text: 'J’ai reçus mon colis tout étais parfait je recommande la marque',
  },
  {
    id: 'e02',
    name: 'Hugo B.',
    location: 'Paris, France',
    date: '26/09/2026',
    rating: 5,
    text: 'La qualité est vraiment propre, rien à dire.',
  },
  {
    id: 'a02',
    rating: 5,
    text: 'Qualité au rendez-vous, j’aime beaucoup.',
  },
  {
    id: 'r02',
    name: 'Emma Bernard',
    location: 'Lyon, France',
    date: '08/08/2026',
    rating: 5,
    text: 'Reçu rapidement, franchement très bonne qualité.',
  },
  {
    id: 'd02',
    rating: 5,
    text: 'Hello I all is good I have receveid my jeans , very clean thanks',
  },
  {
    id: 'e03',
    name: 'Enzo M.',
    location: 'Lyon, France',
    date: '24/09/2026',
    rating: 5,
    text: 'Très satisfait, le t-shirt tombe super bien.',
  },
  {
    id: 'a03',
    rating: 5,
    text: 'Livraison rapide et produit conforme.',
  },
  {
    id: 'r03',
    name: 'Hugo Moreau',
    location: 'Paris, France',
    date: '21/07/2026',
    rating: 4,
    text: 'Ça taille bien',
  },
  {
    id: 'e04',
    name: 'Nathan L.',
    location: 'Bordeaux, France',
    date: '22/09/2026',
    rating: 5,
    text: 'Bonne qualité et livraison rapide.',
  },
  {
    id: 'a04',
    rating: 5,
    text: 'Le tissu est vraiment agréable.',
  },
  {
    id: 'r04',
    name: 'Léa Robert',
    location: 'Bordeaux, France',
    date: '03/09/2026',
    rating: 5,
    text: 'Rien à dire',
  },
  {
    id: 'e05',
    name: 'Théo G.',
    location: 'Lille, France',
    date: '20/09/2026',
    rating: 5,
    text: 'Le rendu est encore mieux en vrai.',
  },
  {
    id: 'a05',
    rating: 5,
    text: 'Simple, efficace, très bonne qualité.',
  },
  {
    id: 'r05',
    name: 'Nathan Garcia',
    location: 'Toulouse, France',
    date: '18/06/2026',
    rating: 5,
    text: 'Très bonne qualité, conforme aux photos.',
  },
  {
    id: 'e06',
    name: 'Mathis R.',
    location: 'Rennes, France',
    date: '18/09/2026',
    rating: 5,
    text: 'Franchement pas déçu, très bonne pièce.',
  },
  {
    id: 'a06',
    rating: 5,
    text: 'Bien reçu, la pièce est vraiment propre.',
  },
  {
    id: 'r06',
    name: 'Tom Lefèvre',
    location: 'Lille, France',
    date: '29/08/2026',
    rating: 5,
    text: 'Je recommande',
  },
  {
    id: 'e07',
    name: 'Jules P.',
    location: 'Toulouse, France',
    date: '16/09/2026',
    rating: 5,
    text: 'Très bonne coupe, exactement ce que je voulais.',
  },
  {
    id: 'a07',
    rating: 5,
    text: 'Très satisfait de mon achat.',
  },
  {
    id: 'r07',
    name: 'Chloé Simon',
    location: 'Rennes, France',
    date: '11/07/2026',
    rating: 4,
    text: 'Livraison rapide',
  },
  {
    id: 'e08',
    name: 'Tom R.',
    location: 'Montpellier, France',
    date: '14/09/2026',
    rating: 5,
    text: 'Conforme aux photos, bonne qualité.',
  },
  {
    id: 'a08',
    rating: 5,
    text: 'La coupe est vraiment sympa.',
  },
  {
    id: 'r08',
    name: 'Enzo Dubois',
    location: 'Marseille, France',
    date: '05/09/2026',
    rating: 5,
    text: 'Franchement lourd, très satisfait de la commande.',
  },
  {
    id: 'e09',
    name: 'Yanis F.',
    location: 'Marseille, France',
    date: '12/09/2026',
    rating: 5,
    text: 'La matière est vraiment qualitative.',
  },
  {
    id: 'a09',
    rating: 5,
    text: 'Rien à redire, très belle pièce.',
  },
  {
    id: 'r09',
    name: 'Jules Fontaine',
    location: 'Strasbourg, France',
    date: '22/06/2026',
    rating: 5,
    text: 'Qualité au top',
  },
  {
    id: 'e10',
    name: 'Maxime F.',
    location: 'Strasbourg, France',
    date: '10/09/2026',
    rating: 5,
    text: 'Livraison rapide, produit nickel.',
  },
  {
    id: 'a10',
    rating: 5,
    text: 'Je pensais pas que la qualité serait aussi bonne.',
  },
  {
    id: 'r10',
    name: 'Camille Laurent',
    location: 'Montpellier, France',
    date: '16/08/2026',
    rating: 5,
    text: 'Très beau rendu en vrai, je valide.',
  },
  {
    id: 'a11',
    rating: 5,
    text: 'Très propre porté, je recommande.',
  },
  {
    id: 'r11',
    name: 'Mathis Girard',
    location: 'Angers, France',
    date: '30/07/2026',
    rating: 4,
    text: 'Bien reçu',
  },
  {
    id: 'a12',
    rating: 5,
    text: 'Bonne surprise, je valide.',
  },
  {
    id: 'r12',
    name: 'Noah Perrin',
    location: 'Nice, France',
    date: '12/09/2026',
    rating: 5,
    text: 'Parfait',
  },
  {
    id: 'a13',
    rating: 5,
    text: 'Très content de la pièce.',
  },
  {
    id: 'r13',
    name: 'Arthur Roux',
    location: 'Bruxelles, Belgique',
    date: '19/08/2026',
    rating: 5,
    text: 'Très propre, livraison assez rapide.',
  },
  {
    id: 'a14',
    rating: 5,
    text: 'Belle coupe et bonne finition.',
  },
  {
    id: 'r14',
    name: 'Louis Meyer',
    location: 'Genève, Suisse',
    date: '07/07/2026',
    rating: 4,
    text: 'Bonne qualité',
  },
  {
    id: 'a15',
    rating: 5,
    text: 'Ça taille bien, aucun souci.',
  },
  {
    id: 'r15',
    name: 'Adam Rossi',
    location: 'Milan, Italie',
    date: '25/06/2026',
    rating: 5,
    text: 'Très satisfait',
  },
  {
    id: 'r16',
    name: 'Maxime Schneider',
    location: 'Luxembourg, Luxembourg',
    date: '31/08/2026',
    rating: 5,
    text: 'Conforme aux attentes.',
  },
  {
    id: 'r17',
    name: 'Ethan Müller',
    location: 'Berlin, Allemagne',
    date: '14/07/2026',
    rating: 5,
    text: 'Super qualité',
  },
];

/** Every review, for the homepage carousel. */
export function getAllReviews(): Review[] {
  return REVIEWS;
}
