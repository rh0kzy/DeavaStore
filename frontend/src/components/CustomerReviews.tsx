"use client";
import { useLanguage } from "@/context/LanguageContext";

const REVIEWS = [
  {
    quote: "The garnet locket is even better in person. I wear it every day, and three people have already asked me where it's from.",
    quoteFr: "Le locket au grenat est encore plus beau en vrai. Je le porte tous les jours et trois personnes m'ont déjà demandé où je l'ai trouvé.",
    name: "Sofia B.", city: "Alger", rating: 5,
  },
  {
    quote: "Ordered a silver bat necklace for my sister's birthday. It arrived wrapped like a little gift from a gothic fairy tale, and the quality is lovely for the price.",
    quoteFr: "Commandé un collier chauve-souris en argent pour l'anniversaire de ma sœur. Il est arrivé emballé comme un petit cadeau de conte de fées gothique, et la qualité est superbe pour le prix.",
    name: "Nadia K.", city: "Oran", rating: 5,
  },
  {
    quote: "Finally a shop in Algeria that sells pieces that actually match my style. The pocket watch pendant is my favourite thing in my jewellery box.",
    quoteFr: "Enfin une boutique en Algérie qui vend des pièces qui ressemblent vraiment à mon style. Le pendentif montre est ma pièce préférée de ma boîte à bijoux.",
    name: "Inès M.", city: "Constantine", rating: 5,
  },
  {
    quote: "The vintage rings feel solid and the stones catch the light beautifully. Shipping took a few days, but every update was by phone and the packaging was careful.",
    quoteFr: "Les bagues vintage sont solides et les pierres accrochent la lumière à merveille. La livraison a pris quelques jours, mais chaque suivi s'est fait par téléphone et l'emballage était soigné.",
    name: "Yasmine D.", city: "Tlemcen", rating: 4,
  },
] as const;

export default function CustomerReviews() {
  const { lang, t } = useLanguage();
  return (
    <section className="reviews" id="reviews">
      <div className="wrap">
        <div className="reviews-head">
          <h2 className="serif">{t("reviews.title")}</h2>
          <p className="muted">{t("reviews.subtitle")}</p>
        </div>
        <div className="reviews-grid">
          {REVIEWS.map(review => (
            <article className="review-card" key={review.name}>
              <div className="review-stars" role="img" aria-label={t("reviews.rating", { rating: review.rating })}>
                <span aria-hidden="true">{"★".repeat(review.rating)}</span>
                <span className="review-stars-off" aria-hidden="true">{"☆".repeat(5 - review.rating)}</span>
              </div>
              <figure className="review-figure">
                <blockquote className="review-quote">“{lang === "fr" ? review.quoteFr : review.quote}”</blockquote>
                <figcaption className="review-author muted">
                  <span className="review-name">{review.name}</span>
                  <span>{t("reviews.city", { city: review.city })}</span>
                </figcaption>
              </figure>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
