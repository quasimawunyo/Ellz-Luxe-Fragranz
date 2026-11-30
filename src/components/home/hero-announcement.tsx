export function HeroAnnouncement({ message }: { message: string }) {
  return (
    <div className="border-y border-espresso/10 bg-white text-espresso" aria-label="Announcement">
      <p className="mx-auto max-w-6xl px-4 py-3 text-center text-sm">{message}</p>
    </div>
  );
}
