import type { Bike } from "./fleet";
import {
  BIKE_STOCK,
  needsCredit,
  src,
  srcSmall,
  type StockPhoto,
} from "@/config/stock";

export type Photo = {
  src: string;
  /** A smaller file for grids, where there is one. */
  small: string;
  alt: string;
  focus: string;
  /** Printed beside the photo when its licence asks for it. */
  credit: string | null;
};

export function creditLine(p: StockPhoto): string {
  const who = p.author ? `${p.author}, ` : "";
  return p.license === "Pexels"
    ? `Photo: ${who}Pexels`
    : `Photo: ${who}${p.license}, via Wikimedia Commons`;
}

/**
 * The picture for a bike: the office's own upload if there is one, else the
 * stand-in of the same model from `config/stock.ts`, else nothing.
 */
export function bikePhoto(bike: Bike): Photo | null {
  if (bike.image) {
    return {
      src: bike.image,
      small: bike.image,
      alt: bike.heroAlt || bike.name,
      focus: "50% 50%",
      credit: null,
    };
  }
  const stock = BIKE_STOCK[bike.slug];
  if (!stock) return null;
  return {
    src: src(stock),
    small: srcSmall(stock),
    alt: stock.alt,
    focus: stock.focus ?? "50% 50%",
    credit: needsCredit(stock) ? creditLine(stock) : null,
  };
}
