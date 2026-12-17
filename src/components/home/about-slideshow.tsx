"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { nextSlide } from "@/lib/about-slides";

export function AboutSlideshow({ slides }: { slides: { src: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [pointerOver, setPointerOver] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const shown = reduced ? 0 : index;

  useEffect(() => {
    if (reduced || pointerOver || focused || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => nextSlide(current, slides.length));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [reduced, pointerOver, focused, slides.length]);

  return (
    <div
      className="relative aspect-[4/3] overflow-hidden bg-espresso/5"
      onPointerEnter={() => setPointerOver(true)}
      onPointerLeave={() => setPointerOver(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setFocused(false);
      }}
    >
      {slides.map((slide, slideIndex) => (
        <Image
          key={slide.src}
          src={slide.src}
          alt={slide.alt}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className={`object-cover ${reduced ? "" : "transition-opacity duration-[1200ms] ease-in-out"} ${slideIndex === shown ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}
