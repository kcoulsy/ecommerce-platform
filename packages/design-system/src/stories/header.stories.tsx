import type { Meta, StoryObj } from "@storybook/react-vite";

import { Header } from "../components/header";
import { CartProvider } from "../components/cart-provider";

const meta = {
  title: "Components/Header",
  component: Header,
  decorators: [
    (Story) => (
      <CartProvider>
        <Story />
      </CartProvider>
    ),
  ],
} satisfies Meta<typeof Header>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomBrand: Story = {
  args: {
    brand: "ATELIER",
  },
};

export const CustomNavigation: Story = {
  args: {
    navigation: [
      { id: "collections", label: "Collections", url: "/collections", groups: [] },
      { id: "new", label: "New Arrivals", url: "/new", groups: [] },
      { id: "sale", label: "Sale", url: "/sale", groups: [] },
    ],
  },
};

export const WithMegamenu: Story = {
  args: {
    navigation: [
      {
        id: "shop",
        label: "Shop",
        url: "/category/all",
        groups: [
          {
            id: "g1",
            title: "Furniture",
            links: [
              { id: "l1", label: "Sofas", url: "/category/sofas" },
              { id: "l2", label: "Chairs", url: "/category/chairs" },
              { id: "l3", label: "Tables", url: "/category/tables" },
            ],
          },
          {
            id: "g2",
            title: "Lighting",
            links: [
              { id: "l4", label: "Pendants", url: "/category/pendants" },
              { id: "l5", label: "Lamps", url: "/category/lamps" },
              { id: "l6", label: "Wall Lights", url: "/category/wall-lights" },
            ],
          },
          {
            id: "g3",
            title: "Textiles",
            links: [
              { id: "l7", label: "Rugs", url: "/category/rugs" },
              { id: "l8", label: "Curtains", url: "/category/curtains" },
              { id: "l9", label: "Cushions", url: "/category/cushions" },
            ],
          },
          {
            id: "g4",
            title: "Decor",
            links: [
              { id: "l10", label: "Vases", url: "/category/vases" },
              { id: "l11", label: "Mirrors", url: "/category/mirrors" },
              { id: "l12", label: "Art", url: "/category/art" },
            ],
          },
        ],
      },
      {
        id: "furniture",
        label: "Furniture",
        url: "/category/furniture",
        groups: [
          {
            id: "g5",
            title: "Living Room",
            links: [
              { id: "l13", label: "Sofas", url: "/category/sofas" },
              { id: "l14", label: "Coffee Tables", url: "/category/coffee-tables" },
              { id: "l15", label: "TV Stands", url: "/category/tv-stands" },
            ],
          },
          {
            id: "g6",
            title: "Bedroom",
            links: [
              { id: "l16", label: "Beds", url: "/category/beds" },
              { id: "l17", label: "Wardrobes", url: "/category/wardrobes" },
              { id: "l18", label: "Nightstands", url: "/category/nightstands" },
            ],
          },
          {
            id: "g7",
            title: "Office",
            links: [
              { id: "l19", label: "Desks", url: "/category/desks" },
              { id: "l20", label: "Office Chairs", url: "/category/office-chairs" },
              { id: "l21", label: "Bookcases", url: "/category/bookcases" },
            ],
          },
        ],
      },
      { id: "lighting", label: "Lighting", url: "/category/lighting", groups: [] },
      { id: "textiles", label: "Textiles", url: "/category/textiles", groups: [] },
      { id: "decor", label: "Decor", url: "/category/decor", groups: [] },
    ],
  },
};

export const MixedNavigation: Story = {
  args: {
    navigation: [
      {
        id: "shop",
        label: "Shop",
        url: "/category/all",
        groups: [
          {
            id: "g1",
            title: "Categories",
            links: [
              { id: "l1", label: "All Products", url: "/category/all" },
              { id: "l2", label: "New In", url: "/category/new" },
              { id: "l3", label: "Sale", url: "/category/sale" },
            ],
          },
        ],
      },
      { id: "furniture", label: "Furniture", url: "/category/furniture", groups: [] },
      { id: "lighting", label: "Lighting", url: "/category/lighting", groups: [] },
      { id: "textiles", label: "Textiles", url: "/category/textiles", groups: [] },
      { id: "decor", label: "Decor", url: "/category/decor", groups: [] },
    ],
  },
};
