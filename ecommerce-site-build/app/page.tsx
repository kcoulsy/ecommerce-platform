import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { products, categories } from "@/lib/data";

export default function HomePage() {
  const featuredProducts = products.filter((p) => p.featured);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative h-[80vh] min-h-[600px] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1920&q=80"
            alt="Modern living room with elegant furniture"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-foreground/30" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl text-background leading-tight text-balance">
              Thoughtfully Designed for Modern Living
            </h1>
            <p className="mt-6 text-lg text-background/90 max-w-lg">
              Discover our curated collection of furniture and home accessories,
              where quality craftsmanship meets timeless design.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button size="lg" asChild className="bg-background text-foreground hover:bg-background/90">
                <Link href="/category/all">Shop Collection</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-background text-background hover:bg-background/10"
              >
                <Link href="/about">Our Story</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20 px-4 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="font-serif text-3xl md:text-4xl">Shop by Category</h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              Explore our carefully curated collections, each designed to bring
              beauty and function to your space.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group relative aspect-[3/4] overflow-hidden rounded-lg"
              >
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-background">
                  <h3 className="font-serif text-2xl">{category.name}</h3>
                  <p className="text-sm text-background/80 mt-1">
                    {category.productCount} products
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20 px-4 lg:px-8 bg-secondary/30">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="font-serif text-3xl md:text-4xl">Featured Products</h2>
              <p className="mt-4 text-muted-foreground max-w-xl">
                Our most loved pieces, selected for their exceptional design and
                craftsmanship.
              </p>
            </div>
            <Link
              href="/category/all"
              className="hidden md:flex items-center gap-2 text-sm font-medium hover:underline"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="mt-8 text-center md:hidden">
            <Button variant="outline" asChild>
              <Link href="/category/all">View All Products</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Brand Story Section */}
      <section className="py-20 px-4 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="relative aspect-square rounded-lg overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1618220179428-22790b461013?w=800&q=80"
                alt="Artisan crafting furniture"
                fill
                className="object-cover"
              />
            </div>
            <div>
              <span className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                Our Philosophy
              </span>
              <h2 className="font-serif text-3xl md:text-4xl mt-4">
                Designed to Last, Built to Inspire
              </h2>
              <p className="mt-6 text-muted-foreground leading-relaxed">
                At MAISON, we believe that every object in your home should tell
                a story. We partner with skilled artisans and sustainable
                manufacturers to create pieces that stand the test of time.
              </p>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                Each product is thoughtfully selected for its quality materials,
                timeless design, and the care put into its creation. Because your
                home deserves nothing less.
              </p>
              <Button className="mt-8" variant="outline" asChild>
                <Link href="/about">
                  Learn More <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="py-20 px-4 lg:px-8 bg-secondary/30">
        <div className="mx-auto max-w-4xl text-center">
          <span className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
            Recognition
          </span>
          <blockquote className="mt-8">
            <p className="font-serif text-2xl md:text-3xl leading-relaxed">
              &ldquo;Playful, vibrant, and bizarrely compelling. MAISON has
              redefined what modern home decor can be.&rdquo;
            </p>
            <footer className="mt-6">
              <p className="font-medium">Design Magazine</p>
            </footer>
          </blockquote>
        </div>
      </section>

      {/* Instagram Section */}
      <section className="py-20 px-4 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="font-serif text-3xl md:text-4xl">Seeing is Believing</h2>
            <p className="mt-4 text-muted-foreground">
              Follow us @maisonhome for daily inspiration
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {[
              "https://images.unsplash.com/photo-1616046229478-9901c5536a45?w=400&q=80",
              "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&q=80",
              "https://images.unsplash.com/photo-1618220179428-22790b461013?w=400&q=80",
              "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=400&q=80",
              "https://images.unsplash.com/photo-1617104678098-de229db51175?w=400&q=80",
              "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=400&q=80",
            ].map((src, index) => (
              <Link
                key={index}
                href="#"
                className="relative aspect-square overflow-hidden group"
              >
                <Image
                  src={src}
                  alt={`Instagram post ${index + 1}`}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/20 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
