"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";
import { CATEGORIES } from "@/lib/categories";
import { deleteProduct, formatPrice, getAllProducts, saveProduct, slugify } from "@/lib/products";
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
};

/** Get a server-side signature, then upload the file straight to Cloudinary. */
async function uploadToCloudinary(file: File, idToken: string): Promise<string> {
  const signResponse = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!signResponse.ok) {
    const body = await signResponse.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `Signing endpoint returned HTTP ${signResponse.status}.`);
  }
  const signed = await signResponse.json() as Partial<CloudinarySignature> & { error?: string };
  if (!signed.cloudName || !signed.apiKey || !signed.timestamp || !signed.signature || !signed.folder) {
    throw new Error(signed.error ?? "Invalid signature response from the server.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signed.apiKey);
  body.append("timestamp", String(signed.timestamp));
  body.append("signature", signed.signature);
  body.append("folder", signed.folder);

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

export default function AdminProducts() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setProducts(await getAllProducts());
    } catch (err) {
      setError("Could not load products: " + message(err));
    }
  }, []);

  useEffect(() => {
    if (!user) { setAllowed(false); setProducts([]); return; }
    let cancelled = false;
    isAdmin(user.uid)
      .then(admin => {
        if (cancelled) return;
        setAllowed(admin);
        if (admin) void load();
      })
      .catch(() => { if (!cancelled) setAllowed(false); });
    return () => { cancelled = true; };
  }, [user, load]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingSlug(null);
    setSlugEdited(false);
    setFile(null);
  };

  const startEdit = (p: Product) => {
    setForm(formFromProduct(p));
    setEditingSlug(p.slug);
    setSlugEdited(true); // keep the doc id stable while editing an existing product
    setFile(null);
    setError("");
    setNotice("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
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

  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!allowed) return <main className="wrap panel center"><p className="muted">Access denied.</p></main>;

  return <main className="wrap">
    <h1 className="serif" style={{fontSize:44}}>Products</h1>
    <p className="muted">Create, edit and delete products. Changes are saved to Firestore.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {notice && <p className="muted" role="status">{notice}</p>}

    <form className="panel" onSubmit={handleSubmit}>
      <h2 className="serif" style={{fontSize:28}}>{editingSlug ? "Edit product" : "New product"}</h2>
      <label htmlFor="product-name">Name *</label>
      <input id="product-name" value={form.name} autoComplete="off" required
        onChange={e => { const name = e.target.value; setForm(prev => ({ ...prev, name, slug: slugEdited ? prev.slug : slugify(name) })); }} />

      <label htmlFor="product-slug">Slug (generated from the name, editable)</label>
      <input id="product-slug" value={form.slug} autoComplete="off" required
        onChange={e => { setSlugEdited(true); setForm(prev => ({ ...prev, slug: e.target.value })); }} />

      <label htmlFor="product-category">Category</label>
      <select id="product-category" value={form.category}
        onChange={e => setForm(prev => ({ ...prev, category: e.target.value as Category }))}>
        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
      </select>

      <label htmlFor="product-price">Price (DA) *</label>
      <input id="product-price" type="number" min="0" step="0.01" value={form.price} autoComplete="off" required
        onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))} />

      <label htmlFor="product-oldprice">Old price (DA, optional)</label>
      <input id="product-oldprice" type="number" min="0" step="0.01" value={form.oldPrice} autoComplete="off"
        onChange={e => setForm(prev => ({ ...prev, oldPrice: e.target.value }))} />

      <label htmlFor="product-tag">Tag (optional)</label>
      <input id="product-tag" value={form.tag} autoComplete="off"
        onChange={e => setForm(prev => ({ ...prev, tag: e.target.value }))} />

      <label htmlFor="product-description">Description</label>
      <textarea id="product-description" rows={3} value={form.description}
        onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />

      <label htmlFor="product-specs">Specs (one per line)</label>
      <textarea id="product-specs" rows={4} value={form.specs} placeholder="Material: silver&#10;Length: 45 cm"
        onChange={e => setForm(prev => ({ ...prev, specs: e.target.value }))} />

      <label htmlFor="product-stock">Stock *</label>
      <input id="product-stock" type="number" min="0" step="1" value={form.stock} autoComplete="off" required
        onChange={e => setForm(prev => ({ ...prev, stock: e.target.value }))} />

      <label htmlFor="product-active" style={{display:"flex",alignItems:"center",gap:8,marginTop:14}}>
        <input id="product-active" type="checkbox" checked={form.active} style={{width:"auto"}}
          onChange={e => setForm(prev => ({ ...prev, active: e.target.checked }))} />
        Active (visible in the shop)
      </label>

      <label htmlFor="product-image">Product image (optional, uploaded to Cloudinary)</label>
      <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp"
        onChange={e => setFile(e.target.files?.[0] ?? null)} />
      {form.imageUrls.length > 0 && <p className="muted">{form.imageUrls.length} existing image(s) kept.</p>}

      <div style={{marginTop:18}}>
        <button className="btn" type="submit" disabled={busy}>{editingSlug ? "Save changes" : "Add product"}</button>
        {editingSlug && <button className="btn ghost" type="button" disabled={busy} onClick={resetForm}>Cancel</button>}
      </div>
    </form>

    <h2 className="serif" style={{fontSize:28}}>Catalog ({products.length})</h2>
    {!products.length ? <p className="muted">No products yet.</p> : products.map(p => (
      <div className="panel" key={p.id}>
        <div className="row"><span><strong>{p.name}</strong></span><span>{formatPrice(p.price)}</span></div>
        <div className="row"><span>Stock: {p.stock} · {p.category}</span><span>{p.active ? "Active" : "Hidden"}</span></div>
        <p className="muted">Slug: {p.slug}</p>
        <div style={{marginTop:10}}>
          <button className="btn ghost" type="button" disabled={busy} onClick={() => startEdit(p)}>Edit</button>
          <button className="btn red" type="button" disabled={busy} onClick={() => void handleDelete(p)}>Delete</button>
        </div>
      </div>
    ))}
  </main>;
}
