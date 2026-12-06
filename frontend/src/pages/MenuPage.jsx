import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Pencil, Plus, Search, Trash2, UtensilsCrossed, X } from 'lucide-react';
import { Brand } from '../components/Shell';
import { useToast } from '../components/Toast';
import { api, getErrorMessage } from '../lib/api';
import { demoCategories, mockMenuService } from '../services/mockMenuService';

const money = (amount) => `USD ${Number(amount).toFixed(2)}`;
const parsePricedOptions = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
  const separator = line.lastIndexOf(':');
  if (separator < 1) throw new Error(`Use “name:price” for menu options; invalid entry: ${line}`);
  const name = line.slice(0, separator).trim();
  const price = Number(line.slice(separator + 1).trim());
  if (!name || !Number.isFinite(price) || price < 0) {
    throw new Error(`Use a non-negative price for menu option: ${line}`);
  }
  return { name, price };
});

function MenuImage({ item }) {
  const [failed, setFailed] = useState(false);
  if (!item.imageUrl || failed) {
    return <div className="menu-image-placeholder"><UtensilsCrossed size={26} /><span>Fresh from our kitchen</span></div>;
  }
  return <img className="menu-item-image" src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setFailed(true)} />;
}

export function PublicMenuPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true') {
      setCategories(demoCategories);
      setItems(mockMenuService.list(filters));
      setDemoMode(true);
      setLoading(false);
      return () => { active = false; };
    }
    Promise.all([
      api.get('/menu/categories'),
      api.get('/menu', { params: filters }),
    ]).then(([categoryResponse, itemResponse]) => {
      if (!active) return;
      setCategories(categoryResponse.data.categories);
      setItems(itemResponse.data.items);
      setDemoMode(false);
    }).catch((requestError) => {
      if (active) {
        setDemoMode(false);
        setError(getErrorMessage(requestError));
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [filters, reloadKey]);

  const searchMenu = (event) => {
    event.preventDefault();
    setFilters((current) => ({ ...current, q: search.trim() || undefined }));
  };

  return <main className="menu-page">
    <header className="menu-nav"><Brand /><div className="menu-nav-actions"><Link to="/">Home</Link><Link className="button button-dark button-small" to="/login">Sign in</Link></div></header>
    <section className="menu-hero">
      <span className="eyebrow"><span className="eyebrow-dot" /> MADE FOR YOUR TABLE</span>
      <h1>A menu worth <em>gathering for.</em></h1>
      <p>Explore the dishes prepared fresh by our kitchen. Ask our team about ingredients or allergens before ordering.</p>
    </section>
    <section className="menu-content" aria-label="Restaurant menu">
      {demoMode && <p className="ui-demo-note" role="status">Showing the local sample menu. Live menu data is not connected.</p>}
      <form className="menu-filters" onSubmit={searchMenu}>
        <label className="menu-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search dishes" aria-label="Search dishes" /><button className="button button-dark button-small" type="submit">Search</button></label>
        <select aria-label="Filter by dietary preference" value={filters.dietaryType || ''} onChange={(event) => setFilters((current) => ({ ...current, dietaryType: event.target.value || undefined }))}>
          <option value="">All dietary types</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="non_vegetarian">Non-vegetarian</option>
        </select>
      </form>
      <nav className="menu-category-list" aria-label="Menu categories">
        <button type="button" className={`category-chip${!filters.category ? ' selected' : ''}`} onClick={() => setFilters((current) => ({ ...current, category: undefined }))}>All dishes</button>
        {categories.map((category) => <button type="button" key={category._id} className={`category-chip${filters.category === category._id ? ' selected' : ''}`} onClick={() => setFilters((current) => ({ ...current, category: category._id }))}>{category.name}</button>)}
      </nav>
      {error ? <div className="menu-state"><strong>We couldn’t load the menu.</strong><p>{error}</p><button className="button button-dark" onClick={() => setReloadKey((key) => key + 1)}>Try again</button></div>
        : loading ? <div className="menu-grid" aria-label="Loading menu">{Array.from({ length: 6 }, (_, index) => <div className="menu-card menu-skeleton" key={index}><span /><div><span /><span /><span /></div></div>)}</div>
          : items.length ? <div className="menu-grid">{items.map((item) => <article className="menu-card" key={item._id}>
            <div className="menu-card-image"><MenuImage item={item} /><span className="menu-card-category">{item.category?.name || 'Menu'}</span></div>
            <div className="menu-card-body"><div className="menu-card-title"><h2>{item.name}</h2><strong>{money(item.price)}</strong></div>
              <p>{item.description || 'Prepared fresh in our kitchen.'}</p>
              <div className="menu-item-badges"><span className={`diet-badge diet-${item.dietaryType}`}><Leaf size={13} />{item.dietaryType.replace('_', ' ')}</span><span>{item.preparationMinutes} min</span><span>Spice {item.spiceLevel}/5</span></div>
              {item.ingredients?.length > 0 && <div className="menu-detail"><strong>Ingredients</strong><span>{item.ingredients.join(', ')}</span></div>}
              {item.allergens?.length > 0 && <div className="menu-detail menu-allergens"><strong>Allergens</strong><span>{item.allergens.join(', ')}</span></div>}
            </div>
          </article>)}</div>
            : <div className="menu-state"><UtensilsCrossed size={27} /><strong>No dishes match those filters.</strong><p>Try another category or search term.</p><button type="button" className="text-button" onClick={() => { setSearch(''); setFilters({}); }}>Clear filters</button></div>}
    </section>
    <footer className="menu-footer"><Brand compact /><span>Good food, thoughtful flow.</span><Link to="/register">Join the table</Link></footer>
  </main>;
}

export function MenuManagementPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { notify } = useToast();

  const loadMenu = () => {
    setLoading(true);
    setError('');
    return Promise.all([api.get('/menu/categories'), api.get('/menu/manage')])
      .then(([categoryResponse, itemResponse]) => {
        setCategories(categoryResponse.data.categories);
        setItems(itemResponse.data.items);
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadMenu(); }, [reloadKey]);

  const saveCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement).entries());
    const payload = { name: form.name.trim(), description: form.description.trim(), sortOrder: Number(form.sortOrder || 0) };
    try {
      if (editingCategory) await api.patch(`/menu/categories/${editingCategory._id}`, payload);
      else await api.post('/menu/categories', payload);
      setEditingCategory(null);
      formElement.reset();
      notify(editingCategory ? 'Category updated.' : 'Category added.');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async (event) => {
    event.preventDefault();
    if (!categories.length) {
      notify('Add a category before creating a menu item.', 'error');
      return;
    }
    setSaving(true);
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement).entries());
    let variants;
    let addOns;
    try {
      variants = parsePricedOptions(form.variants).map(({ name, price }) => ({ name, priceDelta: price }));
      addOns = parsePricedOptions(form.addOns);
    } catch (validationError) {
      notify(validationError.message, 'error');
      setSaving(false);
      return;
    }
    const payload = {
      category: form.category,
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      ingredients: form.ingredients.split(',').map((value) => value.trim()).filter(Boolean),
      allergens: form.allergens.split(',').map((value) => value.trim()).filter(Boolean),
      dietaryType: form.dietaryType,
      spiceLevel: Number(form.spiceLevel),
      preparationMinutes: Number(form.preparationMinutes),
      portionSize: form.portionSize.trim(),
      station: form.station,
      variants,
      addOns,
      imageUrl: form.imageUrl.trim(),
    };
    try {
      if (editingItem) await api.patch(`/menu/${editingItem._id}`, payload);
      else await api.post('/menu', payload);
      setEditingItem(null);
      formElement.reset();
      notify(editingItem ? 'Menu item updated.' : 'Menu item added.');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (item) => {
    try {
      await api.patch(`/menu/${item._id}`, { available: !item.available });
      notify(item.available ? 'Item marked unavailable.' : 'Item available on the menu.');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  const deleteRecord = async () => {
    if (!confirmDelete) return;
    const { type, record } = confirmDelete;
    try {
      await api.delete(type === 'item' ? `/menu/${record._id}` : `/menu/categories/${record._id}`);
      setConfirmDelete(null);
      notify(type === 'item' ? 'Menu item removed.' : 'Category removed.');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  return <section>
    <div className="page-heading"><div><span className="eyebrow">FOOD & CATEGORIES</span><h1>Menu management</h1><p>Keep dish details, dietary information, prices, and availability current.</p></div><Link className="heading-stamp menu-preview-link" to="/menu" target="_blank" rel="noreferrer">Preview customer menu ↗</Link></div>
    {error && <div className="form-error menu-error">{error}<button className="text-button" type="button" onClick={() => setReloadKey((key) => key + 1)}>Retry</button></div>}
    <div className="menu-admin-grid">
      <div className="panel menu-admin-panel">
        <div className="panel-title"><span className="feature-icon"><Plus size={19} /></span><div><h2>{editingCategory ? 'Edit category' : 'Add a category'}</h2><p>Categories organize dishes on the customer menu.</p></div></div>
        <form className="form-stack" onSubmit={saveCategory} key={editingCategory?._id || 'new-category'}>
          <label className="form-field"><span>Category name</span><input name="name" required maxLength="80" defaultValue={editingCategory?.name || ''} placeholder="e.g. Small plates" /></label>
          <label className="form-field"><span>Description <small>OPTIONAL</small></span><input name="description" maxLength="300" defaultValue={editingCategory?.description || ''} placeholder="Short menu description" /></label>
          <label className="form-field"><span>Display order</span><input name="sortOrder" type="number" min="0" max="10000" defaultValue={editingCategory?.sortOrder || 0} /></label>
          <div className="menu-form-actions"><button className="button button-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : editingCategory ? 'Save category' : 'Add category'}</button>{editingCategory && <button className="text-button" type="button" onClick={() => setEditingCategory(null)}>Cancel</button>}</div>
        </form>
        <div className="menu-category-admin-list"><h3>Categories</h3>{categories.length ? categories.map((category) => <div className="menu-category-admin" key={category._id}><span>{category.name}</span><div><button className="icon-button" title={`Edit ${category.name}`} aria-label={`Edit ${category.name}`} onClick={() => setEditingCategory(category)}><Pencil size={14} /></button><button className="icon-button icon-danger" title={`Delete ${category.name}`} aria-label={`Delete ${category.name}`} onClick={() => setConfirmDelete({ type: 'category', record: category })}><Trash2 size={14} /></button></div></div>) : <p className="menu-hint">No categories yet.</p>}</div>
      </div>
      <div className="panel menu-admin-panel">
        <div className="panel-title"><span className="feature-icon feature-icon-warm"><UtensilsCrossed size={19} /></span><div><h2>{editingItem ? 'Edit menu item' : 'Add a menu item'}</h2><p>Include clear ingredient and allergen details.</p></div></div>
        <form className="form-grid menu-item-form" onSubmit={saveItem} key={editingItem?._id || `new-item-${categories.length}`}>
          <label className="form-field form-grid-wide"><span>Dish name</span><input name="name" required maxLength="120" defaultValue={editingItem?.name || ''} placeholder="e.g. Garden herb risotto" /></label>
          <label className="form-field"><span>Category</span><select name="category" required defaultValue={editingItem?.category?._id || categories[0]?._id || ''}>{categories.map((category) => <option value={category._id} key={category._id}>{category.name}</option>)}</select></label>
          <label className="form-field"><span>Price (USD)</span><input name="price" type="number" min="0" max="100000" step="0.01" required defaultValue={editingItem?.price ?? ''} /></label>
          <label className="form-field form-grid-wide"><span>Description</span><input name="description" maxLength="1000" defaultValue={editingItem?.description || ''} placeholder="What makes this dish special?" /></label>
          <label className="form-field form-grid-wide"><span>Ingredients <small>COMMA-SEPARATED</small></span><input name="ingredients" defaultValue={editingItem?.ingredients?.join(', ') || ''} placeholder="Rice, seasonal herbs, parmesan" /></label>
          <label className="form-field form-grid-wide"><span>Allergens <small>COMMA-SEPARATED</small></span><input name="allergens" defaultValue={editingItem?.allergens?.join(', ') || ''} placeholder="Dairy, nuts, gluten" /></label>
          <label className="form-field"><span>Dietary type</span><select name="dietaryType" defaultValue={editingItem?.dietaryType || 'vegetarian'}><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="non_vegetarian">Non-vegetarian</option></select></label>
          <label className="form-field"><span>Spice level (0–5)</span><input name="spiceLevel" type="number" min="0" max="5" defaultValue={editingItem?.spiceLevel ?? 0} /></label>
          <label className="form-field"><span>Prep time (min)</span><input name="preparationMinutes" type="number" min="0" max="600" defaultValue={editingItem?.preparationMinutes ?? 15} /></label>
          <label className="form-field"><span>Portion size</span><input name="portionSize" maxLength="80" defaultValue={editingItem?.portionSize || ''} placeholder="e.g. 250 g" /></label>
          <label className="form-field"><span>Kitchen station</span><select name="station" defaultValue={editingItem?.station || 'main_kitchen'}><option value="main_kitchen">Main kitchen</option><option value="indian_kitchen">Indian kitchen</option><option value="chinese_kitchen">Chinese kitchen</option><option value="bakery">Bakery</option><option value="beverages">Beverages</option><option value="dessert">Dessert</option></select></label>
          <label className="form-field"><span>Variants <small>NAME:PRICE EXTRA, ONE PER LINE</small></span><textarea name="variants" rows="3" defaultValue={editingItem?.variants?.map((variant) => `${variant.name}:${variant.priceDelta}`).join('\n') || ''} placeholder="Large:3.00" /></label>
          <label className="form-field"><span>Add-ons <small>NAME:PRICE, ONE PER LINE</small></span><textarea name="addOns" rows="3" defaultValue={editingItem?.addOns?.map((addOn) => `${addOn.name}:${addOn.price}`).join('\n') || ''} placeholder="Extra cheese:1.50" /></label>
          <label className="form-field form-grid-wide"><span>Image URL <small>OPTIONAL · HTTPS IMAGE URL</small></span><input name="imageUrl" type="url" defaultValue={editingItem?.imageUrl || ''} placeholder="https://…" /></label>
          <div className="menu-form-actions form-grid-wide"><button className="button button-dark" type="submit" disabled={saving || !categories.length}>{saving ? 'Saving…' : editingItem ? 'Save item' : 'Add item'}</button>{editingItem && <button className="text-button" type="button" onClick={() => setEditingItem(null)}>Cancel editing</button>}</div>
          {!categories.length && <p className="field-error form-grid-wide">Add a category before creating a menu item.</p>}
        </form>
      </div>
    </div>
    <div className="panel menu-inventory-panel">
      <div className="directory-heading"><div><h2>Menu items</h2><p>Unavailable items stay in your catalog but won’t show to customers.</p></div><span className="count-pill">{items.length} ITEMS</span></div>
      {loading ? <div className="skeleton-list"><span /><span /><span /></div> : items.length ? <div className="menu-admin-items">{items.map((item) => <article className={`menu-admin-item${item.available ? '' : ' item-unavailable'}`} key={item._id}>
        <div className="menu-admin-item-image"><MenuImage item={item} /></div><div className="menu-admin-item-copy"><strong>{item.name}</strong><span>{item.category?.name || 'Uncategorized'} · {money(item.price)}</span><small>{item.dietaryType.replace('_', ' ')} · {item.preparationMinutes} min · {item.available ? 'Available' : 'Unavailable'}</small></div>
        <div className="menu-admin-item-actions"><button className="text-button" type="button" onClick={() => { setEditingItem(item); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button><button className="text-button" type="button" onClick={() => toggleAvailability(item)}>{item.available ? 'Disable' : 'Enable'}</button><button className="icon-button icon-danger" type="button" aria-label={`Delete ${item.name}`} onClick={() => setConfirmDelete({ type: 'item', record: item })}><Trash2 size={15} /></button></div>
      </article>)}</div> : <div className="empty-state"><UtensilsCrossed size={24} /><strong>No menu items yet</strong><span>Add a dish above to publish it on the customer menu.</span></div>}
    </div>
    {confirmDelete && <div className="confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmDelete(null); }}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"><button className="icon-button confirm-close" aria-label="Close dialog" onClick={() => setConfirmDelete(null)}><X size={17} /></button><span className="eyebrow">PLEASE CONFIRM</span><h2 id="confirm-title">Remove {confirmDelete.type === 'item' ? 'menu item' : 'category'}?</h2><p>{confirmDelete.type === 'category' ? 'Categories with menu items cannot be removed.' : 'This permanently removes the item from the menu catalog.'}</p><div className="menu-form-actions"><button className="button button-dark" type="button" onClick={deleteRecord}>Remove</button><button className="text-button" type="button" onClick={() => setConfirmDelete(null)}>Keep it</button></div></section></div>}
  </section>;
}
