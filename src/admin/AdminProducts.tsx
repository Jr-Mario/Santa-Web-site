import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ProductImage } from '../components/ProductImage.tsx';
import { useShop } from '../context/ShopContext.tsx';
import { api, extractErrorMessage } from '../services/api.ts';
import type { Category, Product } from '../types.ts';
import { formatINR } from '../utils/format.ts';

const PRESET_IMAGES = [
  { label: 'Christmas Tree', url: '/src/assets/images/category_christmas_tree_1798204104843.jpg' },
  { label: 'Glass Ornaments', url: '/src/assets/images/category_ornaments_1798204106172.jpg' },
  { label: 'Warm Lights', url: '/src/assets/images/category_lights_1798204106991.jpg' },
  { label: 'Home Wreath & Decor', url: '/src/assets/images/category_home_decor_1798204107609.jpg' },
  { label: 'Gifts & Santa', url: '/src/assets/images/category_gifts_santa_1798204108022.jpg' },
  { label: 'Living Room Hero', url: '/src/assets/images/hero_christmas_living_1798204101729.jpg' },
];

export function AdminProductsPage() {
  const { categories, notify, refreshCategories } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);

  const loadProducts = () => {
    setLoading(true);
    api.get<{ products: Product[] }>('/products')
      .then((res) => setProducts(res.data.products))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (product: Product) => {
    try {
      await api.delete(`/products/${product.id}`);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      void refreshCategories();
      notify(`Deleted ${product.name}.`);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Catalogue</p>
          <h1 className="font-display text-3xl text-[#0F4C33]">Manage Products ({products.length})</h1>
        </div>
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium hover:bg-[#093322] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search catalogue by product name or category..."
        className="w-full max-w-md px-4 py-2.5 bg-white border border-[#D7D1C2] text-sm focus:outline-none focus:border-[#0F4C33]"
      />

      <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[700px]">
          <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
            <tr>
              <th className="py-3 px-4 font-medium">Product</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium">Price</th>
              <th className="py-3 px-4 font-medium">Stock</th>
              <th className="py-3 px-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE4]">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-[#6B665B]">Loading products...</td></tr>
            ) : filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#FFFDF8]/60">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.images[0]} alt={p.name} className="w-12 h-10 bg-[#F3EFE4] shrink-0" />
                    <span className="font-medium text-[#252525] line-clamp-1">{p.name}</span>
                  </div>
                </td>
                <td className="py-3 px-4 text-[#5F5B52]">{p.categoryName}</td>
                <td className="py-3 px-4 tabular-nums">
                  <span className="font-semibold text-[#0F4C33]">{formatINR(p.discountPrice ?? p.price)}</span>
                  {p.discountPrice && (
                    <span className="text-xs text-[#8A8478] line-through ml-1.5">{formatINR(p.price)}</span>
                  )}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  <span className={p.stock <= 5 ? 'text-[#B91C22] font-semibold' : 'text-[#252525]'}>
                    {p.stock}
                  </span>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    aria-label={`Edit ${p.name}`}
                    className="p-2 text-[#0F4C33] hover:bg-[#EFEBE0] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    aria-label={`Delete ${p.name}`}
                    className="p-2 text-[#B91C22] hover:bg-[#FDF1F0] cursor-pointer ml-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <ProductFormModal
          initial={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            loadProducts();
            void refreshCategories();
          }}
        />
      )}
    </div>
  );
}

function ProductFormModal({
  initial,
  categories,
  onClose,
  onSaved,
}: {
  initial: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useShop();
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState(initial?.category || categories[0]?.slug || 'christmas-trees');
  const [price, setPrice] = useState(initial?.price?.toString() || '');
  const [discountPrice, setDiscountPrice] = useState(initial?.discountPrice?.toString() || '');
  const [stock, setStock] = useState(initial?.stock?.toString() || '10');
  const [imageUrl, setImageUrl] = useState(initial?.images[0] || PRESET_IMAGES[0].url);
  const [description, setDescription] = useState(initial?.description || '');
  const [featured, setFeatured] = useState(initial?.featured || false);
  const [bestSeller, setBestSeller] = useState(initial?.bestSeller || false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        category,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        stock: Number(stock),
        images: [imageUrl],
        description,
        featured,
        bestSeller,
      };
      if (initial) {
        await api.put(`/products/${initial.id}`, payload);
        notify('Product updated.');
      } else {
        await api.post('/products', payload);
        notify('New product added.');
      }
      onSaved();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E6E1D3] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#EFEBE0]">
          <h2 className="font-display text-2xl text-[#0F4C33]">{initial ? 'Edit Product' : 'Add Product'}</h2>
          <button type="button" onClick={onClose} className="p-1 text-[#6B665B] cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 bg-[#FDF1F0] text-xs text-[#B91C22] border border-[#E7C0BE]">{error}</div>}
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Product Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm bg-white">
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Stock Quantity</label>
              <input type="number" min={0} required value={stock} onChange={(e) => setStock(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Price (INR)</label>
              <input type="number" min={1} required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Discount Price (optional)</label>
              <input type="number" min={1} value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Image URL (or select preset)</label>
            <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm mb-2" />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_IMAGES.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setImageUrl(p.url)}
                  className="px-2 py-1 text-[11px] bg-[#F4EFE4] hover:bg-[#E2DCCB] text-[#252525] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
          </div>
          <div className="flex items-center gap-6 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#0F4C33]" />
              <span>Featured</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} className="accent-[#0F4C33]" />
              <span>Best Seller</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-[#EFEBE0]">
            <button type="button" onClick={onClose} className="px-5 py-2.5 border border-[#D7D1C2] text-sm cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium cursor-pointer">
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminInventoryPage() {
  const { notify } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    api.get<{ products: Product[] }>('/products').then((res) => {
      setProducts(res.data.products);
      const map: Record<string, string> = {};
      res.data.products.forEach((p) => { map[p.id] = String(p.stock); });
      setDrafts(map);
    });
  }, []);

  const updateStock = async (p: Product) => {
    const nextStock = Number(drafts[p.id]);
    if (Number.isNaN(nextStock) || nextStock < 0) return;
    try {
      const res = await api.put<{ product: Product }>(`/products/${p.id}`, { stock: nextStock });
      setProducts((prev) => prev.map((x) => (x.id === p.id ? res.data.product : x)));
      notify(`Updated stock for ${p.name}.`);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Stock Control</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Inventory Management</h1>
      </div>

      <div className="bg-white border border-[#E6E1D3] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[540px]">
          <thead className="text-[11px] uppercase tracking-wider text-[#6B665B] bg-[#F6F4EC] border-b border-[#E6E1D3]">
            <tr>
              <th className="py-3 px-4 font-medium">Product</th>
              <th className="py-3 px-4 font-medium">Category</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Quantity</th>
              <th className="py-3 px-4 text-right font-medium">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4EFE4]">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="py-3 px-4 font-medium text-[#252525]">{p.name}</td>
                <td className="py-3 px-4 text-[#6B665B]">{p.categoryName}</td>
                <td className="py-3 px-4 text-xs font-medium">
                  <span className={p.stock === 0 ? 'text-[#B91C22]' : p.stock <= 10 ? 'text-[#9A6A1F]' : 'text-[#0F4C33]'}>
                    {p.stock === 0 ? 'Out of stock' : p.stock <= 10 ? 'Low stock' : 'Healthy'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <input
                    type="number"
                    min={0}
                    value={drafts[p.id] ?? p.stock}
                    onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                    className="w-20 px-2.5 py-1.5 border border-[#D7D1C2] text-sm tabular-nums"
                  />
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => updateStock(p)}
                    className="px-4 py-1.5 bg-[#0F4C33] text-[#FFFDF8] text-xs font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategoriesPage() {
  const { categories, refreshCategories, notify } = useShop();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(PRESET_IMAGES[3].url);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', { name, description, image, featured: true });
      setName('');
      setDescription('');
      await refreshCategories();
      notify('Category created.');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/categories/${id}`);
      await refreshCategories();
      notify('Category removed.');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[#B91C22] font-medium mb-1">Taxonomy</p>
        <h1 className="font-display text-3xl text-[#0F4C33]">Manage Categories</h1>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-[#E6E1D3] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Name</label>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Description</label>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm" />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider text-[#5F5B52] mb-1">Image</label>
          <select value={image} onChange={(e) => setImage(e.target.value)} className="w-full px-3 py-2 border border-[#D7D1C2] text-sm bg-white">
            {PRESET_IMAGES.map((p) => <option key={p.url} value={p.url}>{p.label}</option>)}
          </select>
        </div>
        <button type="submit" className="py-2.5 bg-[#0F4C33] text-[#FFFDF8] text-sm font-medium cursor-pointer">Add Category</button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((c) => (
          <div key={c.id} className="bg-white border border-[#E6E1D3] overflow-hidden flex flex-col">
            <ProductImage src={c.image} alt={c.name} className="aspect-[4/3] w-full bg-[#F3EFE4]" />
            <div className="p-4 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-xl text-[#0F4C33]">{c.name}</h2>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  aria-label={`Delete ${c.name}`}
                  className="text-[#B91C22] p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#6B665B] mt-1 mb-3 flex-1">{c.description}</p>
              <p className="text-xs text-[#0F4C33] font-medium tabular-nums">{c.productCount ?? 0} products</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
