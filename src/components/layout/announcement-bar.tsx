export function AnnouncementBar({ message }: { message: string }) {
  return (
    <div className="border-b border-espresso/10 bg-white text-espresso">
      <p className="mx-auto max-w-7xl px-4 py-2 text-center text-sm">{message}</p>
    </div>
  );
}
