"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { CATEGORIES } from "@/lib/categories";
import { deleteProduct, formatPrice, getAllProducts, saveProduct, slugify } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { stockLabel, stockLevel } from "@/lib/stock";
import type { Category, Product } from "@/lib/types";

type FormState = {
  name: string;
  slug: string;
  category: Category;
  price: string;
  oldPrice: string;
  tag: string;
  description: string;
  specs: string;
  stock: string;
  active: boolean;
  imageUrls: string[];
};

const EMPTY_FORM: FormState = {
  name: "", slug: "", category: CATEGORIES[0], price: "", oldPrice: "", tag: "",
  description: "", specs: "", stock: "0", active: true, imageUrls: [],
};

function formFromProduct(p: Product): FormState {
  return {
    name: p.name,
    slug: p.slug,
    category: p.category,
    price: String(p.price),
    oldPrice: p.oldPrice === undefined ? "" : String(p.oldPrice),
    tag: p.tag ?? "",
    description: p.description,
    specs: p.specs.join("\n"),
    stock: String(p.stock),
    active: p.active,
    imageUrls: [...p.imageUrls],
  };
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

type CloudinarySignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  expiresIn: number;
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** Get a server-side signature, then upload the file straight to Cloudinary. */
async function uploadToCloudinary(file: File, idToken: string): Promise<string> {
  // The server only signs images it knows about; reject anything else here too
  // so a bad file never reaches Cloudinary (and no signature is wasted).
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    throw new Error("Only JPG, PNG and WebP images are allowed.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image is too large (maximum 8 MB).");
  }

  const signResponse = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!signResponse.ok) {
    const body = await signResponse.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `Signing endpoint returned HTTP ${signResponse.status}.`);
  }
  const signed = await signResponse.json() as Partial<CloudinarySignature> & { error?: string };
  if (!signed.cloudName || !signed.apiKey || !signed.timestamp || !signed.signature || !signed.folder || !signed.publicId) {
    throw new Error(signed.error ?? "Invalid signature response from the server.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signed.apiKey);
  body.append("timestamp", String(signed.timestamp));
  body.append("signature", signed.signature);
  body.append("folder", signed.folder);
  body.append("public_id", signed.publicId);

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`,
    { method: "POST", body },
  );
  const result = await uploadResponse.json().catch(() => null) as
    | { secure_url?: string; error?: { message?: string } }
    | null;
  if (!uploadResponse.ok || !result?.secure_url) {
    throw new Error(result?.error?.message ?? `Cloudinary upload returned HTTP ${uploadResponse.status}.`);
  }
  return result.secure_url;
}

function ProductManager() {
  const allowed = useAdminAccess();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (!showForm) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") resetForm(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showForm]);

  const load = useCallback(async () => {
    setLoadingProducts(true);
    try {
      setProducts(await getAllProducts());
      setError("");
      setLoadFailed(false);
    } catch (err) {
      setError("Could not load products: " + message(err));
      setLoadFailed(true);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    if (!allowed) { setProducts([]); return; }
    void load();
  }, [allowed, load]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingSlug(null);
    setSlugEdited(false);
    setFile(null);
    setShowForm(false);
  };

  const startEdit = (p: Product) => {
    setForm(formFromProduct(p));
    setEditingSlug(p.slug);
    setSlugEdited(true); // keep the doc id stable while editing an existing product
    setFile(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoadFailed(false);
    setNotice("");
    const name = form.name.trim();
    // Slugs are Firestore doc ids: always keep them URL safe.
    const slug = slugify(form.slug) || slugify(name);
    const price = Number(form.price);
    const stock = Number(form.stock);
    const oldPrice = form.oldPrice.trim() === "" ? undefined : Number(form.oldPrice);
    if (!name) { setError("Name is required."); return; }
    if (!slug) { setError("Slug is required (or enter a name to generate one)."); return; }
    if (!Number.isFinite(price) || price < 0) { setError("Price must be a number of at least 0."); return; }
    if (oldPrice !== undefined && (!Number.isFinite(oldPrice) || oldPrice < 0)) { setError("Old price must be a number of at least 0."); return; }
    if (!Number.isInteger(stock) || stock < 0) { setError("Stock must be a whole number of at least 0."); return; }
    // Check before uploading: a duplicate slug would collide with another product's Firestore doc.
    if (products.some(p => p.slug === slug && p.slug !== editingSlug)) {
      setError(`A product already uses the slug "${slug}". Choose another slug.`);
      return;
    }

    setBusy(true);
    try {
      let imageUrls = form.imageUrls;
      if (file) {
        try {
          if (!user) throw new Error("You must be signed in to upload images.");
          const idToken = await user.getIdToken();
          const url = await uploadToCloudinary(file, idToken);
          imageUrls = [url, ...imageUrls.filter(u => u !== url)];
        } catch (err) {
          throw new Error("Image upload failed: " + message(err));
        }
      }
      const previous = editingSlug ? products.find(p => p.slug === editingSlug) : undefined;
      await saveProduct({
        name, slug,
        category: form.category,
        price,
        oldPrice,
        tag: form.tag.trim() || undefined,
        description: form.description.trim(),
        specs: form.specs.split("\n").map(s => s.trim()).filter(Boolean),
        imageUrls,
        stock,
        active: form.active,
        createdAt: previous?.createdAt,
      }, editingSlug ?? undefined);
      resetForm();
      setNotice(`Product "${name}" saved.`);
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setError("");
    setLoadFailed(false);
    setNotice("");
    setBusy(true);
    try {
      await deleteProduct(p.slug);
      if (editingSlug === p.slug) resetForm();
      setNotice(`Product "${p.name}" deleted.`);
      await load();
    } catch (err) {
      setError("Could not delete product: " + message(err));
    } finally {
      setBusy(false);
    }
  };

  const q = catalogQuery.trim().toLowerCase();
  const visible = products.filter(p =>
    !q || p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || p.category.toLowerCase().includes(q),
  );

  return (
    <>
      {error && (
        <div className="admin-alert error" role="alert">
          <span>{error}</span>
          {loadFailed && <button className="btn ghost" type="button" onClick={() => void load()}>Try again</button>}
        </div>
      )}
      {notice && <div className="admin-alert notice" role="status">{notice}</div>}

      {showForm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={editingSlug ? "Edit product" : "New product"}>
          <div className="modal-card panel">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <h2 className="serif" style={{fontSize:28,margin:0}}>{editingSlug ? "Edit product" : "New product"}</h2>
              <button className="btn ghost" type="button" onClick={resetForm}>Close</button>
            </div>
            <form className="admin-editor" onSubmit={handleSubmit} style={{margin:0,maxWidth:"none",padding:0,border:0,background:"transparent"}}>
          <div className="admin-editor-head">
            <span className="script">catalog / edit</span>
            <h2 className="serif">{editingSlug ? "Edit product" : "New product"}</h2>
            <p className="muted">Fields marked * are required.</p>
          </div>

          <fieldset className="admin-fieldset">
            <legend>Basics</legend>
            <label htmlFor="product-name">Name *</label>
            <input id="product-name" value={form.name} autoComplete="off" required
              onChange={e => { const name = e.target.value; setForm(prev => ({ ...prev, name, slug: slugEdited ? prev.slug : slugify(name) })); }} />

            <label htmlFor="product-slug">Slug (generated from name, editable)</label>
            <input id="product-slug" value={form.slug} autoComplete="off" required
              onChange={e => { setSlugEdited(true); setForm(prev => ({ ...prev, slug: e.target.value })); }} />

            <label htmlFor="product-category">Category</label>
            <select id="product-category" value={form.category}
              onChange={e => setForm(prev => ({ ...prev, category: e.target.value as Category }))}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>Pricing &amp; stock</legend>
            <div className="admin-field-grid">
              <div>
                <label htmlFor="product-price">Price (DA) *</label>
                <input id="product-price" type="number" min="0" step="0.01" value={form.price} autoComplete="off" required
                  onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="product-oldprice">Old price (DA)</label>
                <input id="product-oldprice" type="number" min="0" step="0.01" value={form.oldPrice} autoComplete="off"
                  onChange={e => setForm(prev => ({ ...prev, oldPrice: e.target.value }))} />
              </div>
            </div>
            <label htmlFor="product-stock">Stock *</label>
            <input id="product-stock" type="number" min="0" step="1" value={form.stock} autoComplete="off" required
              onChange={e => setForm(prev => ({ ...prev, stock: e.target.value }))} />
            <label htmlFor="product-tag">Tag (optional)</label>
            <input id="product-tag" value={form.tag} autoComplete="off"
              onChange={e => setForm(prev => ({ ...prev, tag: e.target.value }))} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>Details</legend>
            <label htmlFor="product-description">Description</label>
            <textarea id="product-description" rows={3} value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />

            <label htmlFor="product-specs">Specs (one per line)</label>
            <textarea id="product-specs" rows={4} value={form.specs} placeholder="Material: silver&#10;Length: 45 cm"
              onChange={e => setForm(prev => ({ ...prev, specs: e.target.value }))} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>Visibility &amp; image</legend>
            <label htmlFor="product-active" className="admin-checkbox">
              <input id="product-active" type="checkbox" checked={form.active}
                onChange={e => setForm(prev => ({ ...prev, active: e.target.checked }))} />
              Active — visible in the shop
            </label>
            <label htmlFor="product-image">Product image (optional, uploaded to Cloudinary)</label>
            <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp"
              onChange={e => setFile(e.target.files?.[0] ?? null)} />
            {form.imageUrls.length > 0 && <p className="muted admin-field-note">{form.imageUrls.length} existing image(s) kept.</p>}
          </fieldset>

          <div className="admin-editor-actions">
            <button className="btn red" type="submit" disabled={busy}>{editingSlug ? "Save changes" : "Add product"}</button>
            {editingSlug && <button className="btn ghost" type="button" disabled={busy} onClick={resetForm}>Cancel</button>}
          </div>
        </form>
          </div>
        </div>
      )}

      <section className="admin-catalog" aria-labelledby="catalog-heading">
        <div className="admin-catalog-head">
          <div>
            <span className="script">your collection</span>
            <h2 className="serif" id="catalog-heading">Catalog ({products.length})</h2>
          </div>
          <div className="admin-catalog-actions">
            <label className="admin-search admin-catalog-search">
              <span aria-hidden="true">⌕</span>
              <span className="sr-only">Search products by name, slug or category</span>
              <input type="search" value={catalogQuery} placeholder="Search catalog"
                onChange={e => setCatalogQuery(e.target.value)} />
            </label>
            <button className="btn red" type="button" onClick={() => { resetForm(); setShowForm(true); }}>Create new product</button>
          </div>
        </div>

          {loadingProducts ? (
            <div className="admin-state"><p className="muted">Loading products…</p></div>
          ) : products.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>No products yet</p>
              <p className="muted">Add your first product with the form alongside.</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>No matching products</p>
              <p className="muted">Try a different name, slug or category.</p>
              <button className="btn ghost" type="button" onClick={() => setCatalogQuery("")}>Clear search</button>
            </div>
          ) : (
            <div className="admin-product-list">
              {visible.map(p => {
                const stockClass = stockLevel(p.stock);
                return (
                  <article className="admin-product" key={p.id}>
                    <img className="admin-product-thumb" src={productImageUrl(p)} alt="" loading="lazy" />
                    <div className="admin-product-info">
                      <h3 className="serif">{p.name}</h3>
                      <p className="admin-product-slug mono">{p.slug}</p>
                      <p className="admin-product-price">{formatPrice(p.price)}</p>
                      <div className="admin-product-meta">
                        <span className={"stock-badge stock-" + stockClass}>
                          {stockLabel(p.stock)}
                        </span>
                        <span>{p.category}</span>
                        <span className={"admin-active" + (p.active ? "" : " hidden")}>{p.active ? "Active" : "Hidden"}</span>
                      </div>
                    </div>
                    <div className="admin-product-actions">
                      <button className="btn ghost admin-btn-sm" type="button" disabled={busy} onClick={() => startEdit(p)}>Edit</button>
                      <button className="btn red admin-btn-sm" type="button" disabled={busy} onClick={() => void handleDelete(p)}>Delete</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
    </>
  );
}

export default function AdminProducts() {
  return (
    <AdminShell title="Products" description="Create, edit and organise the catalog. Changes are saved to Firestore.">
      <ProductManager />
    </AdminShell>
  );
}
