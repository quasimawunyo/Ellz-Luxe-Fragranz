export const ABOUT_SLIDES: { src: string }[] = [
  { src: "/images/about/01-club-de-nuit-intense-man.jpg" },
  { src: "/images/about/02-lattafa-khamrah.jpg" },
  { src: "/images/about/03-khamrah-waha.jpg" },
  { src: "/images/about/04-9am-dive.jpg" },
];

export function nextSlide(index: number, count: number) {
  if (count <= 0) return 0;
  return (index + 1) % count;
}
