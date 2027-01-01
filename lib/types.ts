export const SPECIES_CATEGORIES = [
  "Snake",
  "Lizard",
  "Tortoise",
  "Torto",
  "Amfibi",
  "Mamalia",
  "Bird",
  "Fish",
] as const;

export type SpeciesCategory = (typeof SPECIES_CATEGORIES)[number];
export type SnakeStatus = "Tersedia" | "Dikunci" | "Terjual";
export type SnakeSex = "Jantan" | "Betina";
export type UserRole = "buyer" | "admin";

export type OrderStatus =
  | "menunggu_bayar"
  | "menunggu_verifikasi"
  | "terverifikasi"
  | "dikirim"
  | "selesai"
  | "ditolak"
  | "kedaluwarsa"
  | "dibatalkan";

export type PaymentStatus = "menunggu" | "disetujui" | "ditolak";

export interface FeedingLog {
  date: string; // YYYY-MM-DD
  prey: string; // mis. "Tikus fuzzy 15g (frozen-thawed)"
  result: "Makan" | "Menolak" | "Ganti Kulit";
  notes?: string;
}

export interface SnakePhoto {
  id: string;
  snake_id: string;
  url: string;
  media_type?: "image" | "video";
  caption?: string | null;
  sort_order: number;
}

export interface Snake {
  id: string;
  collection_no: string;
  slug: string;
  category: SpeciesCategory;
  morph: string;
  genetics: string[];
  sex: SnakeSex;
  weight_grams: number;
  hatch_date: string; // YYYY-MM-DD
  price: number; // IDR integer
  status: SnakeStatus;
  locked_until?: string | null;
  locked_by?: string | null;
  feeder_info: string;
  temperament: string;
  description: string;
  feeding_logs: FeedingLog[];
  is_featured: boolean;
  photos: SnakePhoto[];
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  buyer_id: string;
  proof_path: string;
  proof_url?: string | null;
  bank_sender: string;
  account_name: string;
  amount: number;
  status: PaymentStatus;
  review_note?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  snake_id: string;
  snake_ids?: string[];
  buyer_id: string;
  amount: number;
  shipping_zone?: ShippingZone;
  shipping_cost?: number;
  order_status: OrderStatus;
  shipping_name: string;
  shipping_phone: string;
  shipping_address: string;
  tracking_number?: string | null;
  admin_notes?: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  snake?: Snake;
  snakes?: Snake[];
  buyer?: Profile;
  payment?: Payment | null;
}

export type ShippingZone = "jawa" | "luar_jawa_1kg" | "luar_jawa_2kg";

export interface CartItem {
  snakeId: string;
  slug: string;
  collectionNo: string;
  morph: string;
  category: SpeciesCategory;
  price: number;
  photoUrl: string;
}

export interface PaymentMethod {
  id: string;
  name: string; // mis. "Bank BRI"
  account_number: string;
  account_name: string;
  is_active: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  snake_id?: string | null;
  product_label: string;
  reviewer_name: string;
  rating: number; // 1..5
  comment: string;
  image_url?: string | null;
  created_at: string;
}

export interface SnakeFilterParams {
  q?: string;
  category?: string;
  morph?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "weight_desc";
}
