import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "../primitives/button";
import { CartProvider, useCart } from "../components/cart-provider";
import { Footer } from "../components/footer";
import { Header } from "../components/header";
import { ProductCard, type ProductCardProduct } from "../components/product-card";

const product: ProductCardProduct = {
  id: "oak-dining-chair",
  name: "Oak dining chair",
  category: "Furniture",
  price: 320,
  originalPrice: 420,
  images: ["https://images.unsplash.com/photo-1501045661006-fcebe0257c3f?auto=format&fit=crop&w=900&q=80"],
  new: true,
};

function AddToCart() {
  const { addItem } = useCart();
  return <Button onClick={() => addItem(product)}>Add sample item</Button>;
}

function EcommerceDemo() {
  return (
    <CartProvider>
      <div className="-m-6 min-h-screen bg-background">
        <Header />
        <main className="mx-auto grid max-w-7xl gap-8 px-4 py-10 lg:grid-cols-[320px_1fr]">
          <ProductCard product={product} />
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold">Composable commerce shell</h2>
            <p className="max-w-xl text-muted-foreground">
              Framework-neutral ecommerce components adapted from the prototype.
            </p>
            <AddToCart />
          </div>
        </main>
        <Footer />
      </div>
    </CartProvider>
  );
}

const meta = {
  title: "Components/Ecommerce",
  component: EcommerceDemo,
} satisfies Meta<typeof EcommerceDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
