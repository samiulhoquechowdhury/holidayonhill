"use client";

import { usePathname } from "next/navigation";

/**
 * On a phone, a bike's page ends at the booking dock: the footer below it
 * is a second way out of a page whose only job is "book this one". From a
 * laptop up there is room for both, so it shows as usual.
 */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bikePage = /^\/fleet\/[^/]+\/?$/.test(pathname);
  return bikePage ? (
    <div className="hidden lg:block">{children}</div>
  ) : (
    children
  );
}
