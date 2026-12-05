export function AnnouncementBar({ message }: { message: string }) {
  return (
    <div className="border-b border-on-dark/15 bg-ground text-on-dark">
      <p className="mx-auto max-w-7xl px-4 py-2 text-center text-xs leading-5 sm:text-sm">{message}</p>
    </div>
  );
}
