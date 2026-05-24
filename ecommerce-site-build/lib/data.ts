export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  description: string;
  category: string;
  categorySlug: string;
  images: string[];
  colors?: string[];
  sizes?: string[];
  inStock: boolean;
  featured?: boolean;
  new?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount: number;
}

export const categories: Category[] = [
  {
    id: "1",
    name: "Furniture",
    slug: "furniture",
    description: "Thoughtfully designed pieces for modern living",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    productCount: 24,
  },
  {
    id: "2",
    name: "Lighting",
    slug: "lighting",
    description: "Illuminate your space with elegant fixtures",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80",
    productCount: 18,
  },
  {
    id: "3",
    name: "Textiles",
    slug: "textiles",
    description: "Soft furnishings for comfort and style",
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    productCount: 32,
  },
  {
    id: "4",
    name: "Decor",
    slug: "decor",
    description: "Finishing touches that make a house a home",
    image: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80",
    productCount: 45,
  },
];

export const products: Product[] = [
  {
    id: "1",
    name: "Aria Lounge Chair",
    price: 1290,
    description: "A sculptural lounge chair featuring organic curves and premium Italian leather upholstery. Handcrafted by skilled artisans using sustainable materials.",
    category: "Furniture",
    categorySlug: "furniture",
    images: [
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80",
      "https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=800&q=80",
    ],
    colors: ["Cognac", "Black", "Cream"],
    inStock: true,
    featured: true,
  },
  {
    id: "2",
    name: "Luna Pendant Light",
    price: 450,
    originalPrice: 550,
    description: "A minimalist pendant light with a spun brass shade and adjustable cord. Creates warm, ambient lighting perfect for dining areas.",
    category: "Lighting",
    categorySlug: "lighting",
    images: [
      "https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=800&q=80",
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80",
    ],
    colors: ["Brass", "Matte Black", "White"],
    inStock: true,
    featured: true,
    new: true,
  },
  {
    id: "3",
    name: "Merino Wool Throw",
    price: 195,
    description: "Luxuriously soft merino wool throw blanket, hand-woven in Portugal. Perfect for adding warmth and texture to any space.",
    category: "Textiles",
    categorySlug: "textiles",
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
    ],
    colors: ["Oatmeal", "Charcoal", "Sage"],
    inStock: true,
    featured: true,
  },
  {
    id: "4",
    name: "Ceramic Vase Set",
    price: 120,
    description: "A trio of hand-thrown ceramic vases in complementary sizes. Each piece is unique with subtle variations in glaze.",
    category: "Decor",
    categorySlug: "decor",
    images: [
      "https://images.unsplash.com/photo-1612198188060-c7c2a3b66eae?w=800&q=80",
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800&q=80",
    ],
    colors: ["Sand", "Terracotta", "Sage"],
    inStock: true,
    new: true,
  },
  {
    id: "5",
    name: "Oak Console Table",
    price: 890,
    description: "A sleek console table crafted from solid white oak with brass hardware. Features a single drawer for discreet storage.",
    category: "Furniture",
    categorySlug: "furniture",
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
      "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80",
    ],
    inStock: true,
  },
  {
    id: "6",
    name: "Arc Floor Lamp",
    price: 680,
    description: "An elegant arc floor lamp with a marble base and adjustable brass arm. Perfect for reading nooks or living spaces.",
    category: "Lighting",
    categorySlug: "lighting",
    images: [
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80",
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&q=80",
    ],
    colors: ["Brass", "Chrome"],
    inStock: true,
  },
  {
    id: "7",
    name: "Linen Bedding Set",
    price: 340,
    description: "Stone-washed European linen bedding set including duvet cover and two pillowcases. Gets softer with every wash.",
    category: "Textiles",
    categorySlug: "textiles",
    images: [
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80",
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    ],
    colors: ["White", "Natural", "Sage", "Blush"],
    sizes: ["Twin", "Full", "Queen", "King"],
    inStock: true,
    featured: true,
  },
  {
    id: "8",
    name: "Brass Wall Mirror",
    price: 275,
    originalPrice: 325,
    description: "A stunning round wall mirror with a brushed brass frame. Makes any space feel larger and more luminous.",
    category: "Decor",
    categorySlug: "decor",
    images: [
      "https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80",
      "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80",
    ],
    inStock: true,
  },
];
