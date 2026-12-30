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
          <h1 className="serif">{t("home.tagline1")}<br />{t("home.tagline2")}<em>{t("home.taglineEm")}</em><br />{t("home.tagline3")}</h1>
          <p>{t("home.intro")}</p>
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
      <div className="info">
        <span>{t("home.info.handmade")}</span><span>{t("home.info.cod")}</span>
        <span>{t("home.info.phone")}</span><span>{t("home.info.exchange")}</span>
      </div>
      <main className="wrap" id="shop">
        <div className="toolbar"><h2 className="serif">{t("shop.title")}</h2><a href="/shop" className="muted">{t("home.seeAll")}</a></div>
        <FeaturedProducts />
      </main>
      <section className="about" id="about"><div className="wrap">
        <h2 className="serif">{t("home.story.title")}</h2>
        {t("home.story.body").split("\n\n").map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div></section>
      <CustomerReviews />
    </>
  );
}
