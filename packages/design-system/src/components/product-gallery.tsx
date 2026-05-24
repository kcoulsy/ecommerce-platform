import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";

export interface ProductGalleryProps {
  images: string[];
  name: string;
  isNew?: boolean;
  isOnSale?: boolean;
  className?: string;
}

export function ProductGallery({
  images,
  name,
  isNew,
  isOnSale,
  className,
}: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mainRef, mainApi] = useEmblaCarousel({ loop: images.length > 1 });
  const [thumbRef, thumbApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  const onThumbClick = useCallback(
    (index: number) => {
      if (!mainApi) return;
      mainApi.scrollTo(index);
    },
    [mainApi]
  );

  const onSelect = useCallback(() => {
    if (!mainApi) return;
    setSelectedIndex(mainApi.selectedScrollSnap());
    if (thumbApi) {
      thumbApi.scrollTo(mainApi.selectedScrollSnap());
    }
  }, [mainApi, thumbApi]);

  useEffect(() => {
    if (!mainApi) return;
    onSelect();
    mainApi.on("select", onSelect);
    return () => {
      mainApi.off("select", onSelect);
    };
  }, [mainApi, onSelect]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!mainApi) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        mainApi.scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        mainApi.scrollNext();
      }
    },
    [mainApi]
  );

  if (images.length === 0) return null;

  return (
    <div
      className={["space-y-4", className].filter(Boolean).join(" ")}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${name} gallery`}
    >
      <div
        ref={mainRef}
        className="overflow-hidden"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        <div className="flex">
          {images.map((img, i) => (
            <div
              key={i}
              className="relative aspect-square min-w-0 flex-[0_0_100%] overflow-hidden rounded-lg bg-muted"
              role="group"
              aria-roledescription="slide"
              aria-label={`${name} image ${i + 1} of ${images.length}`}
              aria-hidden={i !== selectedIndex}
            >
              <img
                src={img}
                alt={`${name} ${i + 1}`}
                className="h-full w-full object-cover"
                draggable={false}
              />
              {i === 0 && isNew ? (
                <span className="absolute top-4 left-4 rounded bg-foreground px-2.5 py-1 text-xs font-medium text-background">
                  New
                </span>
              ) : null}
              {i === 0 && isOnSale ? (
                <span className="absolute top-4 right-4 rounded bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                  Sale
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 ? (
        <div ref={thumbRef} className="overflow-hidden">
          <div className="flex gap-2">
            {images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onThumbClick(i)}
                className={[
                  "relative aspect-square min-w-0 flex-[0_0_calc(25%-6px)] cursor-pointer overflow-hidden rounded-md bg-muted transition-opacity",
                  selectedIndex === i
                    ? "opacity-100"
                    : "opacity-70 hover:opacity-100",
                ].join(" ")}
                aria-label={`View ${name} image ${i + 1}`}
                aria-current={selectedIndex === i ? "true" : undefined}
              >
                <img
                  src={img}
                  alt={`${name} thumbnail ${i + 1}`}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
