// Revival — domain types + empty seed arrays. Add catalog via Admin (localStorage) or your API.

export interface Product {
  id: string
  name: string
  description: string
  category: string
  mrp: number
  sellingPrice: number
  purchasePrice: number
  discount: number
  rating: number
  reviews: number
  image: string
  retailer: string
  retailerId: string
  city: string
  verified: boolean
  stock: number
  badge?: string
  createdAt: string
  /** "seed" = bundled demo data; "admin" = added from Admin panel (e.g. localStorage) */
  listingSource?: "seed" | "admin"
  /** Human-readable origin for admin / support */
  sourceLabel?: string
}

export interface Category {
  id: string
  name: string
  icon: string
  productCount: number
}

export interface Retailer {
  id: string
  name: string
  shopName: string
  city: string
  pincode: string
  gstNumber?: string
  verified: boolean
  trustScore: number
  totalProducts: number
  totalSales: number
  joinedAt: string
  phone: string
  email: string
  listingSource?: "seed" | "admin"
  sourceLabel?: string
}

export interface Order {
  id: string
  productId: string
  productName: string
  quantity: number
  totalAmount: number
  status: "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled"
  customerName: string
  customerCity: string
  createdAt: string
  deliveryDate?: string
}

export interface Verification {
  id: string
  retailerId: string
  retailerName: string
  productName: string
  billImage: string
  category: string
  mrp: number
  purchasePrice: number
  sellingPrice: number
  quantity: number
  status: "pending" | "approved" | "rejected"
  fraudScore: number
  aiNotes: string
  submittedAt: string
  city: string
}

export const categories: Category[] = [
  { id: "1", name: "Electronics", icon: "Smartphone", productCount: 0 },
  { id: "2", name: "Fashion", icon: "Shirt", productCount: 0 },
  { id: "3", name: "Home & Kitchen", icon: "Home", productCount: 0 },
  { id: "4", name: "Beauty & Personal Care", icon: "Sparkles", productCount: 0 },
  { id: "5", name: "Sports & Fitness", icon: "Dumbbell", productCount: 0 },
  { id: "6", name: "Books & Stationery", icon: "BookOpen", productCount: 0 },
  { id: "7", name: "Toys & Games", icon: "Gamepad2", productCount: 0 },
  { id: "8", name: "Footwear", icon: "Footprints", productCount: 0 },
]

/** No bundled listings — add products from Admin (localStorage) or your API later. */
export const products: Product[] = []

/** No bundled retailers — add from Admin (localStorage) or API later. */
export const retailers: Retailer[] = []

export const orders: Order[] = []

export const verifications: Verification[] = []

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price)
}
