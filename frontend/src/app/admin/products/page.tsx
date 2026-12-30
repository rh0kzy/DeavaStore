"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { categoryLabel, translate, type Lang } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/categories";
import { COLOR_PALETTE, colorLabel, paletteColor, paletteSelection } from "@/lib/colors";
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
  colorsEnabled: boolean;
  colors: string[];
  stock: string;
  active: boolean;
  imageUrls: string[];
};

const EMPTY_FORM: FormState = {
  name: "", slug: "", category: CATEGORIES[0], price: "", oldPrice: "", tag: "",
  description: "", specs: "", colorsEnabled: false, colors: [], stock: "0", active: true, imageUrls: [],
};

function formFromProduct(p: Product): FormState {
  const paletteNames = (p.colors ?? [])
    .map(c => paletteColor(c.name)?.name)
    .filter((name): name is string => Boolean(name));
  return {
    name: p.name,
    slug: p.slug,
    category: p.category,
    price: String(p.price),
    oldPrice: p.oldPrice === undefined ? "" : String(p.oldPrice),
    tag: p.tag ?? "",
    description: p.description,
    specs: p.specs.join("\n"),
    colorsEnabled: paletteNames.length > 0,
    colors: COLOR_PALETTE.filter(c => paletteNames.includes(c.name)).map(c => c.name),
    stock: String(p.stock),
    active: p.active,
    imageUrls: [...p.imageUrls],
  };
}

function message(err: unknown, lang: Lang): string {
  return err instanceof Error ? err.message : translate(lang, "admin.somethingWrong");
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
async function uploadToCloudinary(file: File, idToken: string, lang: Lang): Promise<string> {
  // The server only signs images it knows about; reject anything else here too
  // so a bad file never reaches Cloudinary (and no signature is wasted).
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    throw new Error(translate(lang, "admin.imageType"));
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(translate(lang, "admin.imageTooLarge"));
  }

  const signResponse = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!signResponse.ok) {
    const body = await signResponse.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? translate(lang, "admin.signFailed", { status: signResponse.status }));
  }
  const signed = await signResponse.json() as Partial<CloudinarySignature> & { error?: string };
  if (!signed.cloudName || !signed.apiKey || !signed.timestamp || !signed.signature || !signed.folder || !signed.publicId) {
    throw new Error(signed.error ?? translate(lang, "admin.invalidSignature"));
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
    throw new Error(result?.error?.message ?? translate(lang, "admin.uploadHttp", { status: uploadResponse.status }));
  }
  return result.secure_url;
}

function ProductManager() {
  const allowed = useAdminAccess();
  const { user } = useAuth();
  const { t, lang } = useLanguage();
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
      setError(t("admin.couldNotLoadProducts", { error: message(err, lang) }));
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
    if (!name) { setError(t("admin.nameRequired")); return; }
    if (!slug) { setError(t("admin.slugRequired")); return; }
    if (!Number.isFinite(price) || price < 0) { setError(t("admin.priceInvalid")); return; }
    if (oldPrice !== undefined && (!Number.isFinite(oldPrice) || oldPrice < 0)) { setError(t("admin.oldPriceInvalid")); return; }
    if (!Number.isInteger(stock) || stock < 0) { setError(t("admin.stockInvalid")); return; }
    const chosenColors = form.colorsEnabled ? paletteSelection(form.colors) : [];
    if (form.colorsEnabled && chosenColors.length === 0) { setError(t("admin.colorsRequired")); return; }
    // Check before uploading: a duplicate slug would collide with another product's Firestore doc.
    if (products.some(p => p.slug === slug && p.slug !== editingSlug)) {
      setError(t("admin.slugCollision", { slug }));
      return;
    }

    setBusy(true);
    try {
      let imageUrls = form.imageUrls;
      if (file) {
        try {
          if (!user) throw new Error(t("admin.imageRequired"));
          const idToken = await user.getIdToken();
          const url = await uploadToCloudinary(file, idToken, lang);
          imageUrls = [url, ...imageUrls.filter(u => u !== url)];
        } catch (err) {
          throw new Error(t("admin.uploadFailed", { error: message(err, lang) }));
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
        colors: chosenColors.length ? chosenColors : undefined,
        imageUrls,
        stock,
        active: form.active,
        createdAt: previous?.createdAt,
      }, editingSlug ?? undefined);
      resetForm();
      setNotice(t("admin.saved", { name }));
      await load();
    } catch (err) {
      setError(message(err, lang));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(t("admin.deleteConfirm", { name: p.name }))) return;
    setError("");
    setLoadFailed(false);
    setNotice("");
    setBusy(true);
    try {
      await deleteProduct(p.slug);
      if (editingSlug === p.slug) resetForm();
      setNotice(t("admin.deleted", { name: p.name }));
      await load();
    } catch (err) {
      setError(t("admin.couldNotDelete", { error: message(err, lang) }));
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
          {loadFailed && <button className="btn ghost" type="button" onClick={() => void load()}>{t("cart.retry")}</button>}
        </div>
      )}
      {notice && <div className="admin-alert notice" role="status">{notice}</div>}

      {showForm && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={editingSlug ? t("admin.editProduct") : t("admin.newProduct")}>
          <div className="modal-card panel">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <h2 className="serif" style={{fontSize:28,margin:0}}>{editingSlug ? t("admin.editProduct") : t("admin.newProduct")}</h2>
              <button className="btn ghost" type="button" onClick={resetForm}>{t("admin.close")}</button>
            </div>
            <form className="admin-editor" onSubmit={handleSubmit} style={{margin:0,maxWidth:"none",padding:0,border:0,background:"transparent"}}>
          <div className="admin-editor-head">
            <span className="script">{t("admin.catalogEdit")}</span>
            <h2 className="serif">{editingSlug ? t("admin.editProduct") : t("admin.newProduct")}</h2>
            <p className="muted">{t("admin.requiredHint")}</p>
          </div>

          <fieldset className="admin-fieldset">
            <legend>{t("admin.basics")}</legend>
            <label htmlFor="product-name">{t("admin.name")}</label>
            <input id="product-name" value={form.name} autoComplete="off" required
              onChange={e => { const name = e.target.value; setForm(prev => ({ ...prev, name, slug: slugEdited ? prev.slug : slugify(name) })); }} />

            <label htmlFor="product-slug">{t("admin.slug")}</label>
            <input id="product-slug" value={form.slug} autoComplete="off" required
              onChange={e => { setSlugEdited(true); setForm(prev => ({ ...prev, slug: e.target.value })); }} />

            <label htmlFor="product-category">{t("admin.category")}</label>
            <select id="product-category" value={form.category}
              onChange={e => setForm(prev => ({ ...prev, category: e.target.value as Category }))}>
              {CATEGORIES.map(c => <option key={c} value={c}>{categoryLabel(lang, c)}</option>)}
            </select>
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{t("admin.pricingStock")}</legend>
            <div className="admin-field-grid">
              <div>
                <label htmlFor="product-price">{t("admin.price")}</label>
                <input id="product-price" type="number" min="0" step="0.01" value={form.price} autoComplete="off" required
                  onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))} />
              </div>
              <div>
                <label htmlFor="product-oldprice">{t("admin.oldPrice")}</label>
                <input id="product-oldprice" type="number" min="0" step="0.01" value={form.oldPrice} autoComplete="off"
                  onChange={e => setForm(prev => ({ ...prev, oldPrice: e.target.value }))} />
              </div>
            </div>
            <label htmlFor="product-stock">{t("admin.stock")}</label>
            <input id="product-stock" type="number" min="0" step="1" value={form.stock} autoComplete="off" required
              onChange={e => setForm(prev => ({ ...prev, stock: e.target.value }))} />
            <label htmlFor="product-tag">{t("admin.tag")}</label>
            <input id="product-tag" value={form.tag} autoComplete="off"
              onChange={e => setForm(prev => ({ ...prev, tag: e.target.value }))} />
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{t("admin.details")}</legend>
            <label htmlFor="product-description">{t("admin.description")}</label>
            <textarea id="product-description" rows={3} value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />

            <label htmlFor="product-specs">{t("admin.specs")}</label>
            <textarea id="product-specs" rows={4} value={form.specs} placeholder={t("admin.specsPlaceholder")}
              onChange={e => setForm(prev => ({ ...prev, specs: e.target.value }))} />

            <label htmlFor="product-colors-enabled" className="admin-checkbox">
              <input id="product-colors-enabled" type="checkbox" checked={form.colorsEnabled}
                onChange={e => setForm(prev => ({
                  ...prev,
                  colorsEnabled: e.target.checked,
                  colors: e.target.checked ? prev.colors : [],
                }))} />
              {t("admin.colorsAvailable")}
            </label>
            {form.colorsEnabled && (
              <>
                <p className="muted admin-field-note">{t("admin.colorsHint")}</p>
                <div className="color-palette" role="group" aria-label={t("admin.colorsAvailable")}>
                  {COLOR_PALETTE.map(color => {
                    const label = colorLabel(lang, color.name);
                    const selected = form.colors.includes(color.name);
                    return (
                      <button key={color.name} type="button" className="palette-color"
                        style={{ background: color.hex }}
                        aria-label={label} title={label} aria-pressed={selected}
                        onClick={() => setForm(prev => ({
                          ...prev,
                          colors: selected
                            ? prev.colors.filter(n => n !== color.name)
                            : COLOR_PALETTE.filter(c => prev.colors.includes(c.name) || c.name === color.name).map(c => c.name),
                        }))} />
                    );
                  })}
                </div>
              </>
            )}
          </fieldset>

          <fieldset className="admin-fieldset">
            <legend>{t("admin.visibility")}</legend>
            <label htmlFor="product-active" className="admin-checkbox">
              <input id="product-active" type="checkbox" checked={form.active}
                onChange={e => setForm(prev => ({ ...prev, active: e.target.checked }))} />
              {t("admin.active")}
            </label>
            <label htmlFor="product-image">{t("admin.productImage")}</label>
            <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp"
              onChange={e => setFile(e.target.files?.[0] ?? null)} />
            {form.imageUrls.length > 0 && <p className="muted admin-field-note">{t("admin.existingImages", { count: form.imageUrls.length })}</p>}
          </fieldset>

          <div className="admin-editor-actions">
            <button className="btn red" type="submit" disabled={busy}>{editingSlug ? t("admin.saveChanges") : t("admin.addProduct")}</button>
            {editingSlug && <button className="btn ghost" type="button" disabled={busy} onClick={resetForm}>{t("admin.cancel")}</button>}
          </div>
        </form>
          </div>
        </div>
      )}

      <section className="admin-catalog" aria-labelledby="catalog-heading">
        <div className="admin-catalog-head">
          <div>
            <span className="script">{t("admin.yourCollection")}</span>
            <h2 className="serif" id="catalog-heading">{t("admin.catalog", { count: products.length })}</h2>
          </div>
          <div className="admin-catalog-actions">
            <label className="admin-search admin-catalog-search">
              <span aria-hidden="true">⌕</span>
              <span className="sr-only">{t("admin.searchCatalog")}</span>
              <input type="search" value={catalogQuery} placeholder={t("admin.searchCatalogPlaceholder")}
                onChange={e => setCatalogQuery(e.target.value)} />
            </label>
            <button className="btn red" type="button" onClick={() => { resetForm(); setShowForm(true); }}>{t("admin.createProduct")}</button>
          </div>
        </div>

          {loadingProducts ? (
            <div className="admin-state"><p className="muted">{t("admin.loadingProducts")}</p></div>
          ) : products.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>{t("admin.noProductsYet")}</p>
              <p className="muted">{t("admin.addFirstProduct")}</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>{t("admin.noMatchingProducts")}</p>
              <p className="muted">{t("admin.noMatchingProductsHint")}</p>
              <button className="btn ghost" type="button" onClick={() => setCatalogQuery("")}>{t("admin.clearSearch")}</button>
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
                        <span>{categoryLabel(lang, p.category)}</span>
                        <span className={"admin-active" + (p.active ? "" : " hidden")}>{p.active ? t("admin.activeBadge") : t("admin.hidden")}</span>
                      </div>
                    </div>
                    <div className="admin-product-actions">
                      <button className="btn ghost admin-btn-sm" type="button" disabled={busy} onClick={() => startEdit(p)}>{t("admin.edit")}</button>
                      <button className="btn red admin-btn-sm" type="button" disabled={busy} onClick={() => void handleDelete(p)}>{t("admin.delete")}</button>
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
  const { t } = useLanguage();
  return (
    <AdminShell title={t("admin.productsTitle")} description={t("admin.productsDescription")}>
      <ProductManager />
    </AdminShell>
  );
}
