export const ABOUT_SLIDES: { src: string; alt: string }[] = [
  { src: "/images/about/01-club-de-nuit-intense-man.jpg", alt: "Armaf Club de Nuit Intense Man bottle" },
  { src: "/images/about/02-lattafa-khamrah.jpg", alt: "Lattafa Khamrah bottle" },
  { src: "/images/about/03-khamrah-waha.jpg", alt: "Lattafa Khamrah bottle beside its box" },
  { src: "/images/about/04-9am-dive.jpg", alt: "Afnan 9am Dive bottle" },
];

export function nextSlide(index: number, count: number) {
  if (count <= 0) return 0;
  return (index + 1) % count;
}
