import { Footer } from "@/components/Chrome";
import { FooterGate } from "@/components/FooterGate";
import { Nav } from "@/components/Nav";

/** The site: the navigation above, the footer below (not on a phone on a bike page). */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Nav />
      <main id="main">{children}</main>
      <FooterGate>
        <Footer />
      </FooterGate>
    </>
  );
}
