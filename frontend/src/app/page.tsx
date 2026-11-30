import ProductGrid from "@/components/ProductGrid";

const LOOKS = [
  { file: "look-01", alt: "Deava necklace worn over a black lace top" },
  { file: "look-02", alt: "Deava rings held in a hand" },
  { file: "look-03", alt: "Tonight's Drop bags by Deava" },
  { file: "look-04", alt: "Deava necklace styled with a black top" },
  { file: "look-05", alt: "Deava star charm" },
  { file: "look-06", alt: "Deava pocket watches" },
  { file: "look-07", alt: "Deava studded belt on a white shirt" },
  { file: "look-08", alt: "Deava studded belt" },
];

export default function Home() {
  return (
    <>
      <section className="hero" id="top"><div className="wrap">
        <div>
          <h1 className="serif">Jewelry for<br />every <em>version</em><br />of you.</h1>
          <p>Handmade and curated accessories: pocket watch pendants, garnet lockets, silver wings and studded belts. New pieces drop every week and sell out fast.</p>
          <div className="hero-actions">
            <a className="btn red" href="#shop">Shop tonight&apos;s drop</a>
            <a className="btn ghost" href="#about">Our story</a>
          </div>
        </div>
        <div className="glow">
          <div className="brand"><img src="/images/hero-necklace.png" alt="Ornate silver bat pendant necklace" /></div>
          <span className="sparkle sparkle-a" aria-hidden="true" />
          <span className="sparkle sparkle-b" aria-hidden="true" />
        </div>
      </div></section>
      <div className="info"><span>Handmade &amp; curated</span><span>Cash on delivery</span><span>Order confirmed by phone</span><span>Exchanges within 48h</span></div>
      <main className="wrap" id="shop">
        <div className="toolbar"><h2 className="serif">The collection</h2><a href="/shop" className="muted">See all →</a></div>
        <ProductGrid />
      </main>
      <section className="ig" id="instagram"><div className="wrap">
        <div className="script" style={{color:"var(--garnet2)"}}>@deava.store</div>
        <h2 className="serif">Worn in the wild</h2>
        <p className="muted">Real pieces, real light, straight from our Instagram.</p>
        <div className="ig-grid">
          {LOOKS.map((look) => (
            <a key={look.file} href="https://www.instagram.com/deava.store/" target="_blank" rel="noopener">
              <img src={"/images/" + look.file + ".jpg"} alt={look.alt} loading="lazy" />
            </a>
          ))}
        </div>
        <a className="btn ghost" href="https://www.instagram.com/deava.store/" target="_blank" rel="noopener">Follow @deava.store</a>
      </div></section>
      <section className="about" id="about"><div className="wrap">
        <h2 className="serif">Made for the ones who wear black on purpose</h2>
        <p>Deava started as a small rack of necklaces and grew into a shop for goth, vintage and dark-romantic accessories. Every piece is picked or made by hand, photographed in natural light and shipped from Algeria.</p>
      </div></section>
    </>
  );
}
