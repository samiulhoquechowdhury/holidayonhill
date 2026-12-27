import { FlowHeader } from "@/components/book/FlowHeader";

/**
 * The booking flow: a header with a way out and a way to ask, and nothing
 * else. No footer and no site navigation — somebody halfway through choosing
 * dates does not need twelve links to somewhere else.
 */
export default function FlowLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <FlowHeader />
      <main id="main">{children}</main>
    </>
  );
}
