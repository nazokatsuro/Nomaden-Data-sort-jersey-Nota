export interface PlayerJersey {
  id: string;      // Unique client-side ID
  name: string;    // Player name
  number: string;  // Back squad number
  size: string;    // E.g., S, M, L, XL, XXL, etc.
  notes: string;   // Custom item notes (e.g. "Lengan Panjang", "Kiper")
}

export interface SPKConfig {
  vendorName: string;
  spkNumber: string;
  dateStr: string;
  additionalNotes: string;
  layoutMode: "all-in-one" | "split-by-size"; // How print page handles listing
  bentukKerah: string;        // E.g. "O-Neck", "V-Neck", etc.
  customKerah?: string;
  catatanModel?: string;      // E.g. "Lengan panjang, manset, dll"
  mockupImages?: string[];    // Array of base64 data URLs
}

export const JERSEY_SIZES = [
  "Children",
  "XS Anak",
  "S Anak",
  "M Anak",
  "L Anak",
  "XL Anak",
  "XXL Anak",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "3XL",
  "4XL",
  "5XL",
  "6XL",
  "7XL",
  "8XL",
  "9XL",
  "10XL",
  "Lainnya"
] as const;

export type JerseyFilter = "ALL" | typeof JERSEY_SIZES[number];

export interface ProcessedStats {
  sizeCounts: Record<string, number>;
  totalCount: number;
}

export interface InvoiceItem {
  id: string;
  productName: string;
  qty: number;
  price: number;
}

export interface InvoiceData {
  id: string;
  invoiceNumber: string;
  dateStr: string;
  dueDateStr: string;
  status: "Lunas" | "DP" | "Belum Bayar";
  paymentMethod: "Transfer" | "Cash" | "QRIS";
  
  // Toko
  vendorLogoUrl?: string;
  vendorName: string;
  vendorAddress: string;
  vendorPhone: string;
  vendorInstagram: string;
  vendorWebsite: string;

  // Customer
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerTeam: string;

  // Items
  items: InvoiceItem[];
  discount: number;
  shippingFee: number;
  downPayment: number;

  // Mockups
  mockupImages: string[];
  coverImageIndex: number;

  qrisImageUrl?: string;

  additionalNotes: string;
}

