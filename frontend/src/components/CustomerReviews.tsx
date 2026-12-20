"use client";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const REVIEWS = [
  {
    src: "/images/reviews/customer-jewelry.jpg",
    width: 828, height: 662,
    alt: "Customer photo of Deava jewelry pieces",
    altFr: "Photo cliente de bijoux Deava",
    quote: "Hiii commande bien reçuuu Mercii bcppp wlh ghir bzfff chabinnn",
  },
  {
    src: "/images/reviews/customer-bag.jpg",
    width: 828, height: 670,
    alt: "Customer photo of the black Deava bag",
    altFr: "Photo cliente du sac noir Deava",
    quote: "i love it smm 💕💕",
  },
  {
    src: "/images/reviews/customer-gift-box.jpg",
    width: 828, height: 1111,
    alt: "Customer photo of a Deava gift box with necklaces",
    altFr: "Photo cliente d'une box cadeau Deava avec des colliers",
    quote: "Love ittt ty smmmmm 💗💗💗💗",
  },
  {
    src: "/images/reviews/customer-necklaces.jpg",
    width: 828, height: 605,
    alt: "Customer photo of silver necklaces and a heart locket",
    altFr: "Photo cliente de colliers en argent et d'un médaillon cœur",
    quote: "They're soooooo gorgeous and well madeee 😿😿😿",
  },
  {
    src: "/images/reviews/customer-rings.jpg",
    width: 720, height: 1280,
    alt: "Customer photo of silver rings worn on hands",
    altFr: "Photo cliente de bagues en argent portées aux mains",
  },
  {
    src: "/images/reviews/customer-moon-set.jpg",
    width: 828, height: 920,
    alt: "Customer photo of a moon spiral necklace and rings",
    altFr: "Photo cliente d'un collier spirale lune et de bagues",
    quote: "i got them dear they're so gorgeous y3tik sa7a🤍🙏",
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
            <article className="review-card" key={review.src}>
              <Image
                className="review-photo"
                src={review.src}
                alt={lang === "fr" ? review.altFr : review.alt}
                width={review.width}
                height={review.height}
                sizes="(max-width: 720px) 100vw, (max-width: 1000px) 50vw, 360px"
                loading="lazy"
              />
              {"quote" in review && (
                <blockquote className="review-quote">“{review.quote}”</blockquote>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
