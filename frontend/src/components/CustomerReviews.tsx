const REVIEWS = [
  {
    quote: "The garnet locket is even better in person. I wear it every day, and three people have already asked me where it's from.",
    name: "Sofia B.",
    city: "Alger",
    rating: 5,
  },
  {
    quote: "Ordered a silver bat necklace for my sister's birthday. It arrived wrapped like a little gift from a gothic fairy tale, and the quality is lovely for the price.",
    name: "Nadia K.",
    city: "Oran",
    rating: 5,
  },
  {
    quote: "Finally a shop in Algeria that sells pieces that actually match my style. The pocket watch pendant is my favourite thing in my jewellery box.",
    name: "Inès M.",
    city: "Constantine",
    rating: 5,
  },
  {
    quote: "The vintage rings feel solid and the stones catch the light beautifully. Shipping took a few days, but every update was by phone and the packaging was careful.",
    name: "Yasmine D.",
    city: "Tlemcen",
    rating: 4,
  },
] as const;

export default function CustomerReviews() {
  return (
    <section className="reviews" id="reviews">
      <div className="wrap">
        <div className="reviews-head">
          <h2 className="serif">What our customers say</h2>
          <p className="muted">Notes from the people who wear Deava out in the world.</p>
        </div>
        <div className="reviews-grid">
          {REVIEWS.map((review) => (
            <article className="review-card" key={review.name}>
              <div className="review-stars" role="img" aria-label={`Rated ${review.rating} out of 5`}>
                <span aria-hidden="true">{"★".repeat(review.rating)}</span>
                <span className="review-stars-off" aria-hidden="true">{"☆".repeat(5 - review.rating)}</span>
              </div>
              <figure className="review-figure">
                <blockquote className="review-quote">“{review.quote}”</blockquote>
                <figcaption className="review-author muted">
                  <span className="review-name">{review.name}</span>
                  <span>{review.city}, Algeria</span>
                </figcaption>
              </figure>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
