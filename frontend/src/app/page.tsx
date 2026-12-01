"use client";
import Image from "next/image";
import CustomerReviews from "@/components/CustomerReviews";
import FeaturedProducts from "@/components/FeaturedProducts";
import { useLanguage } from "@/context/LanguageContext";

export default function Home() {
  const { t } = useLanguage();
  return (
    <>
      <section className="hero" id="top"><div className="wrap">
        <div>
          <h1 className="serif">Jewelry for<br />every <em>version</em><br />of you.</h1>
          <p>Handmade and curated accessories: pocket watch pendants, garnet lockets, silver wings and studded belts. New pieces drop every week and sell out fast.</p>
          <div className="hero-actions">
            <a className="btn red" href="#shop">{t("home.shopDrop")}</a>
            <a className="btn ghost" href="#about">{t("home.ourStory")}</a>
          </div>
        </div>
        <div className="glow">
          <div className="brand">
            <Image src="/images/hero-necklace.png" alt="Ornate silver bat pendant necklace" width={460} height={460} sizes="(max-width: 720px) 78vw, 460px" priority />
          </div>
          <span className="sparkle sparkle-a" aria-hidden="true" />
          <span className="sparkle sparkle-b" aria-hidden="true" />
        </div>
      </div></section>
      <div className="info"><span>Handmade &amp; curated</span><span>Cash on delivery</span><span>Order confirmed by phone</span><span>Exchanges within 48h</span></div>
      <main className="wrap" id="shop">
        <div className="toolbar"><h2 className="serif">{t("shop.title")}</h2><a href="/shop" className="muted">See all →</a></div>
        <FeaturedProducts />
      </main>
      <section className="about" id="about"><div className="wrap">
        <h2 className="serif">Made for the ones who wear black on purpose</h2>
        <p>Deava started as a small rack of necklaces and grew into a shop for goth, vintage and dark-romantic accessories. Every piece is picked or made by hand, photographed in natural light and shipped from Algeria.</p>
      </div></section>
      <CustomerReviews />
    </>
  );
}
