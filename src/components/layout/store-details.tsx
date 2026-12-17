import type { ComponentType, ReactNode, SVGProps } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon, SnapchatIcon, TikTokIcon, WhatsAppIcon } from "@/components/brand/social-icons";
import { buttonVariants } from "@/components/ui/button";
import type { StoreSettings } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { safeHttpsUrl, safeSnapchatHandle } from "@/lib/security/urls";
import { ghanaTelHref, whatsappHref } from "@/lib/whatsapp";

function ContactRow({
  icon: Icon,
  children,
  compact = false,
}: {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <p
      className={
        compact
          ? "grid min-h-11 md:min-h-8 grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-2.5"
          : "grid min-h-11 grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-2.5"
      }
    >
      <Icon className="size-4 justify-self-center text-champagne" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export function StoreContact({
  settings,
  className = "mt-3 space-y-2 text-sm",
  compact = false,
  onDark = false,
}: {
  settings: StoreSettings;
  className?: string;
  compact?: boolean;
  onDark?: boolean;
}) {
  const wa = whatsappHref(settings.contactPhone);
  const tel = ghanaTelHref(settings.contactPhone);
  const linkClass = compact
    ? "flex min-h-11 md:min-h-8 w-full items-center"
    : "flex min-h-11 w-full items-center";
  return (
    <div className={className}>
      {settings.location ? (
        <ContactRow icon={MapPin} compact={compact}>
          <span>{settings.location}</span>
        </ContactRow>
      ) : null}
      {settings.contactPhone ? (
        <ContactRow icon={Phone} compact={compact}>
          <a href={tel ?? undefined} className={linkClass}>{settings.contactPhone}</a>
        </ContactRow>
      ) : null}
      {wa ? (
        <ContactRow icon={WhatsAppIcon} compact={compact}>
          <a href={wa} target="_blank" rel="noreferrer" className={onDark ? "inline-flex items-center text-on-dark" : "inline-flex items-center text-channel"}>
            {settings.contactPhone}
          </a>
        </ContactRow>
      ) : null}
      {settings.contactEmail ? (
        <ContactRow icon={Mail} compact={compact}>
          <a href={`mailto:${settings.contactEmail}`} className={`${linkClass} break-all`}>
            {settings.contactEmail}
          </a>
        </ContactRow>
      ) : null}
    </div>
  );
}

export function StoreSocials({
  settings,
  onDark = false,
  compact = false,
}: {
  settings: StoreSettings;
  onDark?: boolean;
  compact?: boolean;
}) {
  const wa = whatsappHref(settings.contactPhone);
  const links: {
    href: string;
    label: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }[] = [
    safeHttpsUrl(settings.instagramUrl)
      ? { href: safeHttpsUrl(settings.instagramUrl), label: "Instagram", Icon: InstagramIcon }
      : null,
    safeHttpsUrl(settings.tiktokUrl) ? { href: safeHttpsUrl(settings.tiktokUrl), label: "TikTok", Icon: TikTokIcon } : null,
    safeSnapchatHandle(settings.snapchatHandle)
      ? {
          href: `https://www.snapchat.com/add/${safeSnapchatHandle(settings.snapchatHandle)}`,
          label: "Snapchat",
          Icon: SnapchatIcon,
        }
      : null,
    wa ? { href: wa, label: "WhatsApp", Icon: WhatsAppIcon } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  if (!links.length) return null;

  const tone: Record<string, string> = {
    Instagram: "border-[#E4405F]/40 text-[#E4405F] hover:bg-[#E4405F] hover:text-white",
    TikTok: onDark
      ? "border-on-dark/40 text-on-dark hover:bg-on-dark hover:text-ground"
      : "border-espresso/20 text-espresso hover:bg-espresso hover:text-[#25F4EE]",
    Snapchat: "border-[#FFFC00] bg-[#FFFC00] text-espresso hover:brightness-95",
    WhatsApp: "border-channel bg-channel text-snow hover:bg-channel/90",
  };

  return (
    <ul className={compact ? "mt-2 flex flex-wrap items-center gap-3" : "mt-3 flex flex-wrap items-center gap-3"}>
      {links.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            target="_blank"
            rel="noreferrer"
            aria-label={link.label}
            title={link.label}
            className={cn(
              compact
                ? "grid size-11 md:size-9 place-items-center rounded-full border transition-colors"
                : "grid size-11 place-items-center rounded-full border transition-colors",
              tone[link.label] ?? "border-espresso/20 text-espresso hover:border-champagne hover:text-champagne",
            )}
          >
            <link.Icon />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function WhatsAppCta({ phone, message }: { phone: string; message?: string }) {
  const href = whatsappHref(phone, message);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "whatsapp" }), "px-8")}>
      WhatsApp
    </a>
  );
}
