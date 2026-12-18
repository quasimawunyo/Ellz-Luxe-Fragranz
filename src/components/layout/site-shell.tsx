import { Suspense } from "react";
import { CartLive, EMPTY_CART } from "@/components/cart/cart-live";
import { CartLoader } from "@/components/cart/cart-loader";
import { PublicAnnouncement } from "@/components/layout/public-announcement";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SalePopup, type SalePopupProduct } from "@/components/layout/sale-popup";
import { SiteChrome } from "@/components/layout/site-chrome";
import { TrustAndPay } from "@/components/layout/trust-and-pay";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { BrandGrid } from "@/components/brand/brand-grid";
import { discountedVariantOffers, primaryImage, sellingVariant } from "@/lib/catalog/helpers";
import { getDiscountedProducts, getStorefrontNav, getStoreSettings } from "@/lib/catalog/queries";

function salePopupProducts(products: Awaited<ReturnType<typeof getDiscountedProducts>>): SalePopupProduct[] {
  return products.flatMap((product) => {
    const selling = sellingVariant(product);
    const offer = discountedVariantOffers(product).find((variant) => variant.id === selling?.id);
    if (!offer || offer.compareAtMinor == null) return [];
    const image = primaryImage(product);
    return [
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        imageUrl: image?.url ?? null,
        imageAlt: image?.alt ?? product.name,
        offers: [
          {
            id: offer.id,
            label: offer.label,
            priceMinor: offer.priceMinor,
            compareAtMinor: offer.compareAtMinor,
          },
        ],
      },
    ];
  });
}

async function ChromeHeader() {
  const [settings, nav] = await Promise.all([getStoreSettings(), getStorefrontNav()]);

  return (
    <>
      <PublicAnnouncement
        location={settings.location}
        phone={settings.contactPhone}
        message={settings.deliveryPromise}
        announcement={settings.announcement}
      />
      <Header cartCount={0} signedIn={false} isAdmin={false} showSale={nav.showSale} showGifts={nav.showGifts} stockedSlugs={nav.stockedSlugs} />
    </>
  );
}

async function SalePopupGate() {
  const discounted = await getDiscountedProducts();
  return <SalePopup products={salePopupProducts(discounted)} />;
}

async function ChromeExtras() {
  const [settings, nav] = await Promise.all([getStoreSettings(), getStorefrontNav()]);
  return (
    <>
      <BrandGrid />
      <TrustAndPay />
      <Footer settings={settings} showSale={nav.showSale} showGifts={nav.showGifts} stockedSlugs={nav.stockedSlugs} />
      <WhatsAppButton phone={settings.contactPhone} />
      {nav.showSale ? (
        <Suspense fallback={null}>
          <SalePopupGate />
        </Suspense>
      ) : null}
    </>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <CartLive initial={EMPTY_CART}>
      <SiteChrome
        header={
          <Suspense fallback={<Header cartCount={0} signedIn={false} ready={false} />}>
            <ChromeHeader />
          </Suspense>
        }
        extras={
          <Suspense fallback={null}>
            <ChromeExtras />
          </Suspense>
        }
      >
        {children}
      </SiteChrome>
      <CartLoader />
    </CartLive>
  );
}
