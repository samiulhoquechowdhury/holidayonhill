import { Button } from "@/components/Bits";
import { Footer } from "@/components/Chrome";
import { Nav } from "@/components/Nav";

/*
 * Rendered by the root layout alone, outside both route groups, so it brings
 * its own navigation and footer.
 */
export default function NotFound() {
  return (
    <>
      <Nav />
      <main id="main">
        <div className="mx-auto max-w-2xl px-5 py-24 text-center">
          <p className="text-12 font-medium tracking-[0.1em] text-[var(--color-beep-ink)] uppercase">
            Nothing here
          </p>
          <h1 className="text-40 mt-3 font-semibold">
            That page has moved on.
          </h1>
          <p className="mt-4 text-16 text-ink-soft">
            The bike you were looking at may have been taken off the fleet, or
            the link may be wrong.
          </p>
          <p className="mt-8 flex flex-wrap justify-center gap-3">
            <Button href="/fleet">See what we have</Button>
            <Button href="/" tone="outline">
              Back to the start
            </Button>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
