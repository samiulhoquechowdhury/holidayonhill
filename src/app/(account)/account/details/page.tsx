import type { Metadata } from "next";
import { AccountHead } from "@/components/account/AccountHead";
import { DetailsForm } from "@/components/account/DetailsForm";
import { currentTraveller } from "@/app/(account)/auth-actions";

export const metadata: Metadata = {
  title: "Your details",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DetailsPage() {
  const me = await currentTraveller();

  return (
    <>
      <AccountHead
        title="Your details"
        intro="Used to fill in every booking, so you do not type them twice."
      />
      <div className="mt-10">
        {me ? (
          <DetailsForm name={me.name} email={me.email} phone={me.phone} />
        ) : null}
      </div>
    </>
  );
}
