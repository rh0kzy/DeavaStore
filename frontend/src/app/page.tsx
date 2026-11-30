import ProductGrid from "@/components/ProductGrid";

export default function Home() {
  return (
    <>
      <section className="hero"><div className="wrap">
        <div>
          <h1 className="serif">Jewelry for<br />every <em>version</em><br />of you.</h1>
          <p>Handmade and curated accessories: pocket watch pendants, garnet lockets, silver wings and studded belts. New pieces drop every week and sell out fast.</p>
          <a className="btn red" href="#shop">Shop tonight's drop</a><a className="btn ghost" href="#about">Our story</a>
        </div>
        <div className="brand">Deava</div>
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
          {["look-01","look-02","look-03","look-04","look-05","look-06","look-07","look-08"].map(n => (
            <img key={n} src={"/images/" + n + ".jpg"} alt="Deava jewelry styled by customers" loading="lazy" />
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
