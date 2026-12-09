/** Shapes returned by the live API (checked against api.kitabwalah.com, 2026-12-09).
 *  Money arrives as strings ("166"); convert with toNumber() from lib/format. */

export interface ImageVersions {
  thumbnail?: string;
  medium?: string;
  large?: string;
  original?: string;
}

export interface CategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface Category extends CategoryRef {
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  productCount: number;
  children: Category[];
  parent?: CategoryRef | null;
}

export interface VendorRef {
  id: number;
  storeName: string;
  storeSlug: string;
}

/** Product as it appears in lists, rails and search results. */
export interface ProductCard {
  id: number;
  title: string;
  slug: string;
  shortDescription?: string | null;
  author: string | null;
  publisher: string | null;
  language?: string | null;
  regularPrice: string;
  salePrice: string | null;
  effectivePrice: string;
  cityPrice: string | null;
  gstRate?: string;
  condition?: "new_condition" | "used_condition" | string;
  bookFormat?: string;
  inStock: boolean;
  stockQuantity?: number;
  soldCount?: number;
  isFeatured?: boolean;
  isNew?: boolean;
  createdAt?: string;
  averageRating?: number | null;
  reviewCount?: number;
  vendor?: VendorRef | null;
  primaryImage?: ImageVersions | null;
  /** Home feeds send this (thumbnail URL) instead of primaryImage. */
  imageUrl?: string | null;
  categories?: CategoryRef[];
}

export interface ProductImage {
  id: number;
  isPrimary: boolean;
  displayOrder: number;
  versions: ImageVersions;
}

export interface Review {
  id: number;
  rating: number;
  title?: string | null;
  comment?: string | null;
  userName?: string | null;
  isVerifiedPurchase?: boolean;
  createdAt: string;
  [k: string]: unknown;
}

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface ProductDetail {
  id: number;
  title: string;
  slug: string;
  sku: string | null;
  isbn: string | null;
  author: string | null;
  publisher: string | null;
  edition: string | null;
  language: string | null;
  binding: string | null;
  pages: number | null;
  genre: string | null;
  weight: string | null;
  dimensions: unknown;
  hsnCode: string | null;
  description: string | null;
  shortDescription: string | null;
  regularPrice: string;
  salePrice: string | null;
  effectivePrice: string;
  discountPercent: number | null;
  cityPrice: string | null;
  cityPrices: { citySlug?: string; cityName?: string; price: string }[];
  gstRate: string;
  condition: string;
  conditionDescription: string | null;
  bookFormat: string;
  inStock: boolean;
  stockQuantity: number;
  soldCount: number;
  returnable: boolean;
  returnWindow: number | null;
  images: ProductImage[];
  categories: CategoryRef[];
  vendor: VendorRef & {
    storeLogo: string | null;
    isVerified: boolean;
    vacationMode: boolean;
    city: string | null;
    state: string | null;
  };
  rating: { average: string; count: number; distribution: Record<string, number> };
  reviews: Paged<Review>;
  createdAt: string;
  updatedAt: string;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  actionType: "category" | "product" | "search" | "url" | string;
  actionValue: string;
  resolvedSlug?: string | null;
  displayOrder: number;
  colors?: { top?: string; sides?: string } | null;
}

export interface BrandTile {
  id: string;
  title: string;
  imageUrl: string;
  actionType: string;
  actionValue: string;
}

export interface Feed {
  count: number;
  items: ProductCard[];
}

export interface HomePayload {
  categories: Category[];
  banners: { top: Banner[]; middle: Banner[] };
  explore: { id: number; title: string; slug: string; imageUrl: string | null }[];
  brandTiles: BrandTile[];
  timerCard: unknown;
  exams: { id: number; name: string; slug: string; imageUrl?: string | null }[];
  pins: Record<string, unknown>;
  feeds: {
    featured: Feed;
    newArrivals: Feed;
    bestSellers: Feed;
    deals: Feed & { total?: number };
    trending: Feed;
  };
  dealZone: Feed & { total?: number };
  rails: Record<string, unknown>;
}

export interface SessionUser {
  id: number | string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  role?: string;
  [k: string]: unknown;
}
