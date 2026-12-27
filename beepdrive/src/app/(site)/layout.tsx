import { Footer } from "@/components/Chrome";
import { Nav } from "@/components/Nav";

/** The site: the navigation above, the footer below. */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Nav />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
