import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "../primitives/button";
import { ContentMedia, type ContentMediaAsset, type ContentMediaLink } from "./content-media";

export type ContentCarouselSlide = {
  asset: ContentMediaAsset;
  title?: string | null;
  body?: string | null;
  link?: ContentMediaLink;
};

export type ContentCarouselProps = {
  slides: ContentCarouselSlide[];
  className?: string;
};

export function ContentCarousel({ slides, className }: ContentCarouselProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [carouselRef, api] = useEmblaCarousel({ loop: slides.length > 1 });

  const onSelect = useCallback(() => {
    if (!api) return;
    setSelectedIndex(api.selectedScrollSnap());
  }, [api]);

  useEffect(() => {
    if (!api) return;
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, onSelect]);

  if (slides.length === 0) return null;

  return (
    <section className={["relative", className].filter(Boolean).join(" ")} aria-roledescription="carousel">
      <div ref={carouselRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((slide, index) => (
            <div
              key={`${slide.asset.id}-${index}`}
              className="min-w-0 flex-[0_0_100%]"
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
            >
              <ContentMedia asset={slide.asset} title={slide.title} body={slide.body} link={slide.link} />
            </div>
          ))}
        </div>
      </div>
      {slides.length > 1 ? (
        <>
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <Button type="button" size="icon" variant="secondary" onClick={() => api?.scrollPrev()}>
              <ChevronLeftIcon className="size-4" />
              <span className="sr-only">Previous slide</span>
            </Button>
            <Button type="button" size="icon" variant="secondary" onClick={() => api?.scrollNext()}>
              <ChevronRightIcon className="size-4" />
              <span className="sr-only">Next slide</span>
            </Button>
          </div>
          <div className="mt-3 flex justify-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.asset.id}
                type="button"
                className={[
                  "size-2 rounded-full transition-colors",
                  selectedIndex === index ? "bg-foreground" : "bg-muted-foreground/40",
                ].join(" ")}
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => api?.scrollTo(index)}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
