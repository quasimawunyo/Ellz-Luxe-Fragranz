import Link from "next/link";
import { getAdminStoreSettings } from "@/lib/catalog/queries";
import { saveSettingsAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/forms/form-status";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { formatDeliveryFees } from "@/lib/delivery/fees";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isSuperAdminRole } from "@/lib/auth/roles";

export const metadata = { title: "Settings · Shop desk" };

export default async function AdminSettingsPage() {
  const [settings, auth] = await Promise.all([getAdminStoreSettings(), requireAdmin()]);
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Store settings</h1>
      <p className="mt-2 text-sm text-taupe">Contact, delivery fees, and story copy shown on the shop.</p>
      {isSuperAdminRole(auth.role) ? (
        <p className="mt-4 text-sm">
          <Link href="/admin/settings/control" className="text-leaf underline underline-offset-4">
            Control
          </Link>
          <span className="text-taupe"> — staff roles, keys, the callback URL, and the data source.</span>
        </p>
      ) : null}
      <ActionForm action={saveSettingsAction} encType="multipart/form-data" className="mt-8 space-y-4">
        <div>
          <Label htmlFor="announcement">Announcement</Label>
          <Input id="announcement" name="announcement" defaultValue={settings.announcement} />
          <p className="mt-1 text-sm text-taupe">Leave empty to use the default text.</p>
        </div>
        <div>
          <Label htmlFor="contactEmail">Contact email</Label>
          <Input id="contactEmail" name="contactEmail" defaultValue={settings.contactEmail} />
        </div>
        <div>
          <Label htmlFor="contactPhone">Contact phone</Label>
          <Input id="contactPhone" name="contactPhone" defaultValue={settings.contactPhone} />
        </div>
        <div>
          <Label htmlFor="location">Location</Label>
          <Input id="location" name="location" defaultValue={settings.location} />
        </div>
        <div>
          <Label htmlFor="instagramUrl">Instagram URL</Label>
          <Input id="instagramUrl" name="instagramUrl" defaultValue={settings.instagramUrl} />
        </div>
        <div>
          <Label htmlFor="tiktokUrl">TikTok URL</Label>
          <Input id="tiktokUrl" name="tiktokUrl" defaultValue={settings.tiktokUrl} />
        </div>
        <div>
          <Label htmlFor="snapchatHandle">Snapchat</Label>
          <Input id="snapchatHandle" name="snapchatHandle" defaultValue={settings.snapchatHandle} />
        </div>
        <div>
          <Label htmlFor="momoNumber">MoMo number</Label>
          <Input id="momoNumber" name="momoNumber" defaultValue={settings.momoNumber} />
        </div>
        <div>
          <Label htmlFor="momoMerchantId">MoMo merchant ID</Label>
          <Input id="momoMerchantId" name="momoMerchantId" defaultValue={settings.momoMerchantId} />
        </div>
        <div>
          <Label htmlFor="bankName">Bank</Label>
          <Input id="bankName" name="bankName" defaultValue={settings.bankName} />
        </div>
        <div>
          <Label htmlFor="bankAccount">Bank account</Label>
          <Input id="bankAccount" name="bankAccount" defaultValue={settings.bankAccount} />
        </div>
        <div>
          <Label htmlFor="openingHours">Opening hours</Label>
          <Textarea id="openingHours" name="openingHours" defaultValue={settings.openingHours} />
          <p className="mt-1 text-sm text-taupe">Leave empty to hide the hours on the About page.</p>
        </div>
        <div>
          <Label htmlFor="authenticityCheck">How to check a box and batch code</Label>
          <Textarea id="authenticityCheck" name="authenticityCheck" defaultValue={settings.authenticityCheck} />
          <p className="mt-1 text-sm text-taupe">Leave empty to hide that section on the Authenticity page.</p>
        </div>
        <div>
          <Label htmlFor="aboutStory">About story</Label>
          <Textarea id="aboutStory" name="aboutStory" defaultValue={settings.aboutStory} />
        </div>
        <div>
          <Label htmlFor="deliveryPromise">Delivery line</Label>
          <Textarea id="deliveryPromise" name="deliveryPromise" defaultValue={settings.deliveryPromise} />
          <p className="mt-1 text-sm text-taupe">Shown in the header, on the bottle, in the cart, at checkout, and on Shipping.</p>
        </div>
        <div>
          <Label htmlFor="shippingNote">Shipping note</Label>
          <Textarea id="shippingNote" name="shippingNote" defaultValue={settings.shippingNote} />
        </div>
        <div>
          <Label htmlFor="returnsNote">Returns note</Label>
          <Textarea id="returnsNote" name="returnsNote" defaultValue={settings.returnsNote} />
        </div>
        <div>
          <Label htmlFor="privacyNote">Privacy</Label>
          <Textarea id="privacyNote" name="privacyNote" defaultValue={settings.privacyNote} />
        </div>
        <div>
          <Label htmlFor="termsNote">Terms</Label>
          <Textarea id="termsNote" name="termsNote" defaultValue={settings.termsNote} />
        </div>
        <div>
          <Label htmlFor="authenticityNote">Authenticity page</Label>
          <Textarea id="authenticityNote" name="authenticityNote" defaultValue={settings.authenticityNote} />
          <p className="mt-1 text-sm text-taupe">Admin note: this is the public page. Do not write official distributor unless you have written that yourself.</p>
        </div>
        <div>
          <Label htmlFor="scentFamilies">Scent families</Label>
          <Textarea id="scentFamilies" name="scentFamilies" defaultValue={settings.scentFamilies.join("\n")} />
          <p className="mt-1 text-sm text-taupe">One family per line. These are the choices on a bottle.</p>
        </div>
        <div>
          <Label htmlFor="brandOfTheMonth">Brand of the month</Label>
          <Input id="brandOfTheMonth" name="brandOfTheMonth" defaultValue={settings.brandOfTheMonth} />
          <p className="mt-1 text-sm text-taupe">Admin note: leave this blank until you name the brand. The shop will not choose one.</p>
        </div>
        <h2 className="pt-4 text-lg font-semibold">Homepage hero</h2>
        <p className="text-sm text-taupe">Wrap the gold phrase in asterisks, for example Your scent. *Your signature.* Leave the subline empty to name the brands with the most bottles.</p>
        <div>
          <Label htmlFor="heroEyebrow">Eyebrow</Label>
          <Input id="heroEyebrow" name="heroEyebrow" defaultValue={settings.heroEyebrow} maxLength={80} />
        </div>
        <div>
          <Label htmlFor="heroHeadline">Headline</Label>
          <Input id="heroHeadline" name="heroHeadline" defaultValue={settings.heroHeadline} maxLength={82} />
        </div>
        <div>
          <Label htmlFor="heroSubline">Subline</Label>
          <Textarea id="heroSubline" name="heroSubline" defaultValue={settings.heroSubline} maxLength={260} />
          <p className="mt-1 text-sm text-taupe">Leave empty to use the default text.</p>
        </div>
        <div>
          <Label htmlFor="heroPrimaryLabel">Shop button</Label>
          <Input id="heroPrimaryLabel" name="heroPrimaryLabel" defaultValue={settings.heroPrimaryLabel} maxLength={40} />
        </div>
        <div>
          <Label htmlFor="heroSecondaryLabel">WhatsApp button</Label>
          <Input id="heroSecondaryLabel" name="heroSecondaryLabel" defaultValue={settings.heroSecondaryLabel} maxLength={40} />
        </div>
        <div>
          <Label htmlFor="heroImageUrl">Hero photo address</Label>
          <Input id="heroImageUrl" name="heroImageUrl" defaultValue={settings.heroImageUrl} />
        </div>
        <div>
          <Label htmlFor="heroImageFile">Or upload a photo</Label>
          <Input id="heroImageFile" name="heroImageFile" type="file" accept="image/jpeg,image/png,image/webp,image/avif" />
        </div>
        <div>
          <Label htmlFor="heroImageAlt">Photo description</Label>
          <Input id="heroImageAlt" name="heroImageAlt" defaultValue={settings.heroImageAlt} maxLength={160} />
        </div>
        <h2 className="pt-4 text-lg font-semibold">Delivery</h2>
        <p className="text-sm text-taupe">
          Pickup at Ells Luxe Annex is free. Set a fee only where you know it. Leave this blank, or leave an area out, and that place stays quoted on WhatsApp.
          One fee per line: Region | amount, or Region | Area | amount.
        </p>
        <div>
          <Label htmlFor="deliveryFees">Delivery fees</Label>
          <Textarea id="deliveryFees" name="deliveryFees" defaultValue={formatDeliveryFees(settings.deliveryFees)} rows={8} />
        </div>
        <div>
          <Label htmlFor="deliveryAccraNote">Greater Accra note</Label>
          <Input
            id="deliveryAccraNote"
            name="deliveryAccraNote"
            defaultValue={settings.deliveryMethods.find((method) => method.id === "accra")?.description ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="deliveryNationalNote">Rest of Ghana note</Label>
          <Input
            id="deliveryNationalNote"
            name="deliveryNationalNote"
            defaultValue={settings.deliveryMethods.find((method) => method.id === "national")?.description ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="deliveryPickupNote">Pickup note</Label>
          <Input
            id="deliveryPickupNote"
            name="deliveryPickupNote"
            defaultValue={settings.deliveryMethods.find((method) => method.id === "pickup")?.description ?? ""}
          />
        </div>
        <Button type="submit" className="w-full sm:w-auto">Save</Button>
      </ActionForm>
    </div>
  );
}
