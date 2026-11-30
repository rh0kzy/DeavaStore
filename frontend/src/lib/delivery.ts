export type DeliveryMethod = "domicile" | "stopdesk";

export interface Wilaya {
  code: number;
  name: string;
  /** Home delivery fee in DA, or null when the carrier does not serve this wilaya. */
  domicile: number | null;
  /** Stopdesk / office pickup fee in DA, or null when unavailable. */
  stopdesk: number | null;
  /** Indicative delivery time. */
  delay: string;
}

/**
 * Packers Delivery tariffs ex-Alger (source: tarifs-livraison.pdf).
 * null means the carrier does not offer that delivery mode for the wilaya.
 */
export const WILAYAS: Wilaya[] = [
  { code: 1, name: "Adrar", domicile: 1100, stopdesk: 850, delay: "2-7 days" },
  { code: 2, name: "Chlef", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 3, name: "Laghouat", domicile: 800, stopdesk: 450, delay: "24-96 h" },
  { code: 4, name: "Oum El Bouaghi", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 5, name: "Batna", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 6, name: "Béjaïa", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 7, name: "Biskra", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 8, name: "Béchar", domicile: 1000, stopdesk: 750, delay: "2-7 days" },
  { code: 9, name: "Blida", domicile: 500, stopdesk: 300, delay: "12-24 h" },
  { code: 10, name: "Bouira", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 11, name: "Tamanrasset", domicile: 1100, stopdesk: 900, delay: "2-7 days" },
  { code: 12, name: "Tébessa", domicile: 800, stopdesk: 450, delay: "24-48 h" },
  { code: 13, name: "Tlemcen", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 14, name: "Tiaret", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 15, name: "Tizi Ouzou", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 16, name: "Alger", domicile: 400, stopdesk: 250, delay: "1-24 h" },
  { code: 17, name: "Djelfa", domicile: 750, stopdesk: 450, delay: "24-96 h" },
  { code: 18, name: "Jijel", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 19, name: "Sétif", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 20, name: "Saïda", domicile: 700, stopdesk: 550, delay: "24-48 h" },
  { code: 21, name: "Skikda", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 22, name: "Sidi Bel Abbès", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 23, name: "Annaba", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 24, name: "Guelma", domicile: 700, stopdesk: 500, delay: "24-48 h" },
  { code: 25, name: "Constantine", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 26, name: "Médéa", domicile: 600, stopdesk: 300, delay: "12-48 h" },
  { code: 27, name: "Mostaganem", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 28, name: "M'Sila", domicile: 700, stopdesk: 500, delay: "24-96 h" },
  { code: 29, name: "Mascara", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 30, name: "Ouargla", domicile: 800, stopdesk: 500, delay: "2-6 days" },
  { code: 31, name: "Oran", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 32, name: "El Bayadh", domicile: 900, stopdesk: 500, delay: "2-6 days" },
  { code: 33, name: "Illizi", domicile: 1200, stopdesk: 1100, delay: "2-7 days" },
  { code: 34, name: "Bordj Bou Arréridj", domicile: 700, stopdesk: 500, delay: "24-48 h" },
  { code: 35, name: "Boumerdès", domicile: 600, stopdesk: 300, delay: "12-48 h" },
  { code: 36, name: "El Tarf", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 37, name: "Tindouf", domicile: 1300, stopdesk: 850, delay: "2-7 days" },
  { code: 38, name: "Tissemsilt", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 39, name: "El Oued", domicile: 700, stopdesk: 550, delay: "24-48 h" },
  { code: 40, name: "Khenchela", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 41, name: "Souk Ahras", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 42, name: "Tipaza", domicile: 600, stopdesk: 400, delay: "12-48 h" },
  { code: 43, name: "Mila", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 44, name: "Aïn Defla", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 45, name: "Naâma", domicile: 900, stopdesk: 650, delay: "2-5 days" },
  { code: 46, name: "Aïn Témouchent", domicile: 700, stopdesk: 450, delay: "24-48 h" },
  { code: 47, name: "Ghardaïa", domicile: 800, stopdesk: 450, delay: "2-4 days" },
  { code: 48, name: "Relizane", domicile: 700, stopdesk: 400, delay: "24-48 h" },
  { code: 49, name: "Timimoun", domicile: 1000, stopdesk: 750, delay: "2-6 days" },
  { code: 50, name: "Bordj Badji Mokhtar", domicile: null, stopdesk: null, delay: "3-10 days" },
  { code: 51, name: "Ouled Djellal", domicile: 800, stopdesk: 600, delay: "2-6 days" },
  { code: 52, name: "Béni Abbès", domicile: 1200, stopdesk: 700, delay: "3-10 days" },
  { code: 53, name: "In Salah", domicile: 1000, stopdesk: 1000, delay: "2-6 days" },
  { code: 54, name: "In Guezzam", domicile: null, stopdesk: null, delay: "4-8 days" },
  { code: 55, name: "Touggourt", domicile: 800, stopdesk: 550, delay: "2-6 days" },
  { code: 56, name: "Djanet", domicile: null, stopdesk: null, delay: "2-7 days" },
  { code: 57, name: "El M'Ghair", domicile: 800, stopdesk: null, delay: "2-6 days" },
  { code: 58, name: "El Meniaa", domicile: 1000, stopdesk: 700, delay: "2-6 days" },
];

export const DELIVERY_METHODS: { value: DeliveryMethod; label: string; hint: string }[] = [
  { value: "domicile", label: "Home delivery", hint: "Delivered to your address." },
  { value: "stopdesk", label: "Stopdesk pickup", hint: "Collect from a Packers office." },
];

export function getWilaya(name: string): Wilaya | undefined {
  return WILAYAS.find(w => w.name === name);
}

/** Fee for a wilaya and delivery method, or null when that option is unavailable. */
export function deliveryFee(wilaya: Wilaya | undefined, method: DeliveryMethod): number | null {
  if (!wilaya) return null;
  return method === "stopdesk" ? wilaya.stopdesk : wilaya.domicile;
}

/** Fee by wilaya name, or null when unknown / unavailable. */
export function deliveryFeeFor(name: string, method: DeliveryMethod): number | null {
  return deliveryFee(getWilaya(name), method);
}

/** True when the wilaya has at least one delivery option. */
export function isWilayaServed(wilaya: Wilaya | undefined): boolean {
  return !!wilaya && (wilaya.domicile !== null || wilaya.stopdesk !== null);
}
