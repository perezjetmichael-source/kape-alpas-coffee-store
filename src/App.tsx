import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft, ArrowRight, BarChart3, Bell, Boxes, Building2, Check, CheckCircle2, ChevronDown, CircleDollarSign,
  Clock3, Coffee, CreditCard, Download, Eye, EyeOff, FileText, Heart, Home, LayoutDashboard, Leaf, LogOut,
  MapPin, Menu, Minus, Package, PackageCheck, Plus, Search, Settings, ShieldCheck, ShoppingBag, ShoppingCart,
  Star, Store, Truck, User, UserCog, UserRound, Users, Warehouse, X, Zap,
} from 'lucide-react'
import {
  channelTotals, customers, inventoryBatches, orders, organization, peso, products, productTotals, salesTotal,
  subscriptions, suppliers, warehouse, type Product,
} from './data'
import { Badge, Button, Card, Input, Select, Title } from './ui'
import {
  createOrder, fetchProducts, getCurrentSession, registerCustomer, submitReview, signInAdmin, signInCustomer, signOut, getAdminRole, fetchMyOrders, fetchAdminOrders, fetchAdminCustomers, fetchAdminSubscriptionStatuses, updateOrderStatus, fetchAdminProducts, fetchSupplierOptions, saveProduct, setProductActive, fetchAdminSuppliers, saveSupplier, setSupplierActive, fetchStockAdjustments, adjustStock, fetchTeamMembers, fetchOrganization, updateOrganization, fetchAdminReviews, setReviewPublished, subscribeToCoffee, fetchMySubscriptions, changeMySubscription, fetchAdminSubscriptions, createSubscriptionOrder, fetchPublishedReviews, fetchProductReviews, FREQUENCY_OPTIONS, frequencyLabel, type SubscriptionFrequency, type SubscriptionRow, type AdminSubscription, type TeamMember, type AdminProduct, type AdminSupplier, type AdminOrder, type AdminReview, type CheckoutInfo, type MyOrder,
} from './lib/supabase'

type CartItem = { product: Product; size: '250g' | '500g' | '1kg'; quantity: number }
type Route = { page: string; id?: string }

const routeFromHash = (): Route => {
  const [page = 'home', id] = window.location.hash.replace(/^#\/?/, '').split('/')
  return { page: page || 'home', id }
}

const nav = (page: string, id?: string) => {
  window.location.hash = `/${page}${id ? `/${id}` : ''}`
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function Logo({ admin = false, compact = false }: { admin?: boolean; compact?: boolean }) {
  return (
    <div className="logo">
      <span className="logo-mark"><Coffee size={20} /></span>
      {!compact && <span><strong>Kape Alpas</strong><small>{admin ? 'AGILA CORP. · ADMIN' : 'PHILIPPINE SPECIALTY COFFEE'}</small></span>}
    </div>
  )
}

function StoreHeader({ user, cartCount, onCart, onLogout }: { user: string | null; cartCount: number; onCart: () => void; onLogout: () => void }) {
  const [mobile, setMobile] = useState(false)
  return (
    <>
      <div className="announcement">Free delivery on orders over ₱1,500 <span>·</span> Subscribe & Save 15% <span>·</span> Philippine-grown coffee</div>
      <header className="store-header">
        <button className="nav-logo" onClick={() => nav('home')}><Logo /></button>
        <nav className={mobile ? 'main-nav open' : 'main-nav'}>
          {['Shop', 'Collections', 'About Kape Alpas', 'Subscribe & Save'].map((label) => (
            <button key={label} onClick={() => { nav(label === 'Shop' ? 'shop' : label === 'Collections' ? 'collections' : label === 'About Kape Alpas' ? 'about' : 'subscribe'); setMobile(false) }}>{label}</button>
          ))}
        </nav>
        <div className="nav-actions">
          <button className="cart-icon" aria-label="Cart" onClick={onCart}><ShoppingBag size={19} />{cartCount > 0 && <span>{cartCount}</span>}</button>
          {user ? <div className="user-menu"><button onClick={() => nav('account')}><span className="avatar">{user[0]}</span><ChevronDown size={14} /></button><div><button onClick={() => nav('account')}>My Account</button><button onClick={onLogout}>Sign Out</button></div></div> : <div className="auth-actions"><Button variant="ghost" onClick={() => nav('signin')}>Sign In</Button><Button variant="outline" onClick={() => nav('register')}>Register</Button></div>}
          <button className="mobile-menu" onClick={() => setMobile(!mobile)} aria-label="Menu"><Menu size={22} /></button>
        </div>
      </header>
    </>
  )
}

function Footer() {
  const groups = {
    Shop: ['All Coffee', 'Arabica', 'Barako', 'Robusta'],
    Account: ['Sign In', 'Register', 'My Orders', 'Subscriptions', 'Addresses'],
    Information: ['About Us', 'Our Farms', 'Brewing Guide', 'Wholesale', 'Contact'],
  }
  return (
    <footer>
      <div className="footer-grid">
        <div><Logo /><p>Philippine-grown coffee, roasted fresh and delivered nationwide.</p></div>
        {Object.entries(groups).map(([title, links]) => <div key={title}><strong>{title}</strong>{links.map((link) => <button key={link} onClick={() => nav(link === 'All Coffee' ? 'shop' : link === 'Sign In' ? 'signin' : link === 'Register' ? 'register' : link === 'My Orders' || link === 'Subscriptions' || link === 'Addresses' ? 'account' : link === 'About Us' || link === 'Our Farms' ? 'about' : 'info')}>{link}</button>)}</div>)}
      </div>
      <div className="footer-bottom"><span>© 2026 Kape Alpas · Agila Corp.</span><span><button onClick={() => nav('info')}>Privacy Policy</button><button onClick={() => nav('info')}>Terms of Service</button><button onClick={() => nav('info')}>Refund Policy</button></span></div>
    </footer>
  )
}

function ProductImage({ product, className = '' }: { product: Product; className?: string }) {
  return <div className={`product-image ${className}`} style={{ backgroundImage: "url('/coffee-products.png')", backgroundPosition: product.imagePosition }} />
}

function Stars({ rating, reviews }: { rating: number; reviews?: number }) {
  return <span className="rating"><Star size={14} fill="currentColor" /> {rating}{reviews !== undefined && <small> ({reviews})</small>}</span>
}

function ProductCard({ product, add }: { product: Product; add: (product: Product) => void }) {
  const out = product.stock === 0
  return (
    <Card className="product-card">
      <button className="product-media" onClick={() => nav('product', String(product.id))}>
        <ProductImage product={product} />
        {!out && <Badge>Subscribe & Save 15%</Badge>}
        {out && <span className="stock-overlay">Out of Stock</span>}
      </button>
      <div className="product-card-body">
        <div className="product-meta">{product.origin} · {product.roast} Roast</div>
        <button className="product-title" onClick={() => nav('product', String(product.id))}>{product.name}</button>
        <Stars rating={product.rating} reviews={product.reviews} />
        <div className="product-buy"><span><strong>{peso(product.prices['250g'])}</strong><small> / 250g</small></span><Button disabled={out} onClick={() => add(product)}>{out ? 'Unavailable' : 'Add'}</Button></div>
      </div>
    </Card>
  )
}

function HomePage({ add }: { add: (product: Product) => void }) {
  const { data: reviews, error: reviewsError } = useLoad(fetchPublishedReviews)
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <Badge>100% Philippine-Grown · Roasted to Order</Badge>
          <h1>Coffee from the <em>Philippine Highlands</em></h1>
          <p>Single-origin beans from Benguet, Sagada, Batangas, and Kalinga. Roasted fresh, shipped to your door.</p>
          <div><Button variant="accent" onClick={() => nav('shop')}>Shop Now <ArrowRight size={17} /></Button><Button variant="outline" onClick={() => nav('subscribe')}>Subscribe & Save 15%</Button></div>
        </div>
      </section>
      <section className="feature-strip">
        {[[Leaf, 'Single-Origin Beans', 'Direct from highland farms'], [Zap, 'Freshly Roasted', 'Roasted to order weekly'], [Truck, 'Nationwide Delivery', 'Luzon, Visayas, Mindanao'], [Clock3, 'Subscribe & Save', 'Monthly delivery, 15% off']].map(([Icon, title, text]) => <div key={String(title)}><span><Icon size={20} /></span><div><strong>{String(title)}</strong><small>{String(text)}</small></div></div>)}
      </section>
      <main>
        <section className="section">
          <div className="section-head"><Title eyebrow="ROASTED THIS WEEK">Featured Coffees</Title><button className="text-link" onClick={() => nav('shop')}>View all <ArrowRight size={15} /></button></div>
          <div className="product-grid four">{products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} add={add} />)}</div>
        </section>
        <section className="section">
          <Title eyebrow="FIND YOUR COFFEE">Shop Collections</Title>
          <div className="collection-grid">
            {[['Single Origin', 'Coffee from one Philippine growing region'], ['Blends', 'Carefully paired Philippine beans'], ['Dark Roast Favorites', 'Longer-roasted local beans']].map(([title, text], index) => <button key={title} className="collection-card" style={{ backgroundPosition: `${20 + index * 32}% center` }} onClick={() => nav('shop')}><span><strong>{title}</strong><small>{text}</small><b>Shop now <ArrowRight size={14} /></b></span></button>)}
          </div>
        </section>
        <section className="subscription-banner"><div><span>SUBSCRIBE & SAVE</span><h2>Fresh coffee, every month.</h2><p>Choose your beans, grind, and quantity. We deliver fresh every month. Cancel anytime.</p></div><Button variant="accent" onClick={() => nav('subscribe')}>Start Subscription — Save 15%</Button></section>
        <section className="section testimonials">
          <Title eyebrow="REVIEWS">What Our Customers Say</Title>
          <div>{reviewsError ? <Card><p>Reviews are temporarily unavailable.</p></Card> : reviews === null ? <Card><p>Loading published reviews…</p></Card> : reviews.length === 0 ? <Card><p>No customer reviews have been published yet.</p></Card> : reviews.map((review) => <Card key={review.id}><div className="five-stars">{'★'.repeat(Math.max(1, Math.min(5, review.rating)))}</div>{review.title && <strong>{review.title}</strong>}<p>“{review.body || 'A Kape Alpas customer shared this review.'}”</p><small>{review.product_name}</small></Card>)}</div>
        </section>
      </main>
    </>
  )
}

const SHOP_COLLECTIONS = {
  arabica: { title: 'Arabica Favorites', subtitle: 'Smooth Philippine Arabica beans from highland farms', matches: (product: Product) => product.name.includes('Arabica') },
  dark: { title: 'Dark Roast Favorites', subtitle: 'Bold, full-bodied coffees for a deeper cup', matches: (product: Product) => product.roast === 'Dark' },
  classics: { title: 'Local Classics', subtitle: 'Distinctive Philippine coffees, including Barako and Robusta', matches: (product: Product) => /Liberica|Barako|Robusta/.test(product.name) },
} as const

type ShopCollection = keyof typeof SHOP_COLLECTIONS

function ShopPage({ add, collection }: { add: (product: Product) => void; collection?: string }) {
  const [search, setSearch] = useState('')
  const [selectedCollection, setSelectedCollection] = useState(collection && collection in SHOP_COLLECTIONS ? collection : 'All')
  const [origin, setOrigin] = useState('All')
  const [roast, setRoast] = useState('All')
  const [inStock, setInStock] = useState(false)
  const [sort, setSort] = useState('Featured')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const selectedCollectionInfo = selectedCollection !== 'All' && selectedCollection in SHOP_COLLECTIONS ? SHOP_COLLECTIONS[selectedCollection as ShopCollection] : null
  const filtered = useMemo(() => {
    const result = products.filter((product) => {
      if (!product.active) return false
      const matchesCollection = selectedCollection === 'All' || (selectedCollection in SHOP_COLLECTIONS && SHOP_COLLECTIONS[selectedCollection as ShopCollection].matches(product))
      return matchesCollection && (origin === 'All' || product.origin.includes(origin)) && (roast === 'All' || product.roast === roast) && (!inStock || product.stock > 0) && `${product.name} ${product.origin}`.toLowerCase().includes(search.toLowerCase())
    })
    if (sort === 'Price low–high') result.sort((a, b) => a.prices['250g'] - b.prices['250g'])
    if (sort === 'Price high–low') result.sort((a, b) => b.prices['250g'] - a.prices['250g'])
    if (sort === 'Top rated') result.sort((a, b) => b.rating - a.rating)
    return result
  }, [origin, roast, search, sort, selectedCollection, inStock])
  const filterPanel = <aside className={filtersOpen ? 'filters open' : 'filters'}><div className="filter-mobile-head"><strong>Filters</strong><button onClick={() => setFiltersOpen(false)}><X /></button></div><FilterGroup title="Coffee Collection" options={['All', ...Object.values(SHOP_COLLECTIONS).map((item) => item.title)]} value={selectedCollection === 'All' ? 'All' : SHOP_COLLECTIONS[selectedCollection as ShopCollection].title} setValue={(value) => setSelectedCollection(value === 'All' ? 'All' : Object.entries(SHOP_COLLECTIONS).find(([, item]) => item.title === value)?.[0] || 'All')} /><FilterGroup title="Origin" options={['All', 'Benguet', 'Sagada', 'Batangas', 'Kalinga']} value={origin} setValue={setOrigin} /><FilterGroup title="Roast Level" options={['All', 'Light', 'Medium', 'Medium-Dark', 'Dark']} value={roast} setValue={setRoast} /><div className="filter-group"><strong>Availability</strong><label><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> In stock</label></div></aside>
  return (
    <main className="shop-page">
      <Title eyebrow={selectedCollectionInfo ? 'COFFEE COLLECTION' : 'OUR COFFEE'} subtitle={selectedCollectionInfo?.subtitle || 'Philippine-grown beans roasted fresh for every brew method'}>{selectedCollectionInfo?.title || 'All Philippine Coffee'}</Title>
      <div className="shop-layout">
        {filterPanel}
        <div className="shop-results">
          <div className="shop-toolbar"><Button className="filter-button" variant="outline" onClick={() => setFiltersOpen(true)}>Filters</Button><div className="search-field"><Search size={18} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search coffee beans or origins..." /></div><Select value={sort} onChange={(event) => setSort(event.target.value)}><option>Featured</option><option>Price low–high</option><option>Price high–low</option><option>Top rated</option></Select></div>
          <div className="product-grid">{filtered.map((product) => <ProductCard key={product.id} product={product} add={add} />)}</div>
        </div>
      </div>
    </main>
  )
}

function FilterGroup({ title, options, value, setValue }: { title: string; options: string[]; value: string; setValue: (value: string) => void }) {
  return <div className="filter-group"><strong>{title}</strong>{options.map((option) => <label key={option}><input type="radio" checked={value === option} onChange={() => setValue(option)} /> {option}</label>)}</div>
}

function ProductPage({ id, add, onSubscribed }: { id?: string; add: (product: Product, size: '250g' | '500g' | '1kg', quantity: number) => void; onSubscribed: () => void }) {
  const product = products.find((item) => item.id === Number(id)) || products[0]
  const [size, setSize] = useState<'250g' | '500g' | '1kg'>('250g')
  const [grind, setGrind] = useState('Whole Bean')
  const [quantity, setQuantity] = useState(1)
  const [subscribe, setSubscribe] = useState(false)
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('monthly')
  const [subscribing, setSubscribing] = useState(false)
  const price = product.prices[size] * (subscribe ? 0.85 : 1)
  const startSubscribe = async () => { const session = await getCurrentSession(); if (!session) { nav('signin'); return } setSubscribing(true) }
  return (
    <main className="product-page">
      <button className="back-link" onClick={() => nav('shop')}><ArrowLeft size={16} /> Back to Products</button>
      <div className="product-detail">
        <div className="product-gallery"><ProductImage product={product} className="large" /><div className="thumbnails">{[product, products[(product.id + 1) % 6], products[(product.id + 2) % 6]].map((item, index) => <button key={index}><ProductImage product={item} /></button>)}</div></div>
        <div className="product-info">
          <div className="eyebrow">{product.origin} · {product.roast} Roast</div><h1>{product.name}</h1><Stars rating={product.rating} reviews={product.reviews} />
          <div className={product.stock ? 'stock-good' : 'stock-out'}>{product.stock ? `In stock · ${product.stock} units available` : 'Out of stock'}</div>
          <OptionSet label="Grind Option" options={['Whole Bean', 'Espresso', 'Pour Over', 'French Press']} value={grind} setValue={setGrind} />
          <OptionSet label="Weight" options={['250g', '500g', '1kg']} value={size} setValue={(value) => setSize(value as typeof size)} />
          <button className={subscribe ? 'subscribe-toggle on' : 'subscribe-toggle'} onClick={() => { setSubscribe(!subscribe); setQuantity((current) => Math.min(current, 10)) }}><span><Check size={15} /></span><div><strong>Subscribe & Save 15%</strong><small>Pick how often · Pause, skip or cancel anytime</small></div><b>{subscribe ? 'On' : 'Off'}</b></button>
          {subscribe && <OptionSet label="Deliver" options={FREQUENCY_OPTIONS.map((item) => item.label)} value={frequencyLabel(frequency)} setValue={(label) => setFrequency(FREQUENCY_OPTIONS.find((item) => item.label === label)?.value ?? 'monthly')} />}
          <div className="price-row"><strong>{peso(Math.round(price))}</strong><div className="stepper"><button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={15} /></button><span>{quantity}</span><button onClick={() => setQuantity(Math.min(subscribe ? 10 : 999, quantity + 1))}><Plus size={15} /></button></div></div>
          {subscribe ? <div className="detail-actions"><Button variant="accent" disabled={!product.stock} onClick={() => void startSubscribe()}>Subscribe & Save 15%</Button></div> : <div className="detail-actions"><Button variant="outline" disabled={!product.stock} onClick={() => add(product, size, quantity)}><ShoppingBag size={17} /> Add to Cart</Button><Button variant="accent" disabled={!product.stock} onClick={() => { add(product, size, quantity); nav('checkout') }}>Buy Now</Button></div>}
          {subscribe && <small style={{ display: 'block', marginTop: 8, color: 'var(--muted)', fontSize: 10 }}>Your first delivery is ordered right away. Payment is Cash on Delivery.</small>}
          <div className="trust-row">{[[Truck, 'Free delivery', 'Orders ₱1,500+'], [PackageCheck, 'Freshness guaranteed', 'Roasted to order'], [ShieldCheck, 'Secure checkout', 'GCash, Maya, card']].map(([Icon, title, text]) => <div key={String(title)}><Icon size={21} /><strong>{String(title)}</strong><small>{String(text)}</small></div>)}</div>
        </div>
      </div>
      <div className="product-lower"><div><h2>About This Coffee</h2><p>{product.name} is grown by partner farmers in {product.origin}. The beans are harvested in season, sorted at the farm, and roasted in small batches at our Kape Alpas roastery before dispatch.</p></div><div><h2>Product Details</h2><dl><dt>Origin</dt><dd>{product.origin}</dd><dt>Roast Level</dt><dd>{product.roast}</dd><dt>Grind Options</dt><dd>Whole Bean, Espresso, Pour Over, French Press</dd><dt>Weight Options</dt><dd>250g, 500g, 1kg</dd><dt>Farm / Supplier</dt><dd>{product.supplier}</dd><dt>Best Before</dt><dd>{product.bestBefore}</dd><dt>Storage</dt><dd>{product.storage}</dd></dl></div></div>
      <ProductReviews productId={product.uuid} />
      {subscribing && <SubscribeDialog product={product} size={size} quantity={quantity} frequency={frequency} onClose={() => setSubscribing(false)} onDone={onSubscribed} />}
    </main>
  )
}

function ProductReviews({ productId }: { productId?: string }) {
  const { data: reviews, error } = useLoad(() => productId ? fetchProductReviews(productId) : Promise.resolve([]))
  if (!productId) return null
  return <section className="product-reviews"><div className="product-reviews-head"><div><span className="eyebrow">CUSTOMER REVIEWS</span><h2>What customers say</h2></div><small>{reviews === null ? 'Loading…' : `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`}</small></div>{error ? <p>Reviews are temporarily unavailable.</p> : reviews === null ? <p>Loading reviews…</p> : reviews.length === 0 ? <p>No reviews yet. Be the first to share your experience after your delivered order.</p> : <div className="product-review-list">{reviews.map((review) => <Card key={review.id}><div className="five-stars">{'★'.repeat(Math.max(1, Math.min(5, review.rating)))}</div>{review.title && <strong>{review.title}</strong>}<p>{review.body || 'A customer shared a rating for this coffee.'}</p><small>Verified purchase · {new Date(review.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })}</small></Card>)}</div>}</section>
}

function SubscribeDialog({ product, size, quantity, frequency, onClose, onDone }: { product: Product; size: '250g' | '500g' | '1kg'; quantity: number; frequency: SubscriptionFrequency; onClose: () => void; onDone: () => void }) {
  const [info, setInfo] = useState<CheckoutInfo>(emptyCheckoutInfo)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState<{ order_number: string; total_amount: number; next_delivery_date: string } | null>(null)
  // Pre-fill from the details saved at registration (only fills empty boxes).
  useEffect(() => {
    getCurrentSession().then((session) => {
      if (!session) return
      const meta = session.user.user_metadata || {}
      const [first = '', ...rest] = String(meta.full_name || '').split(' ')
      const saved = meta.delivery_address || {}
      setInfo((current) => ({
        email: current.email || session.user.email || '',
        phone: current.phone || String(meta.phone || ''),
        firstName: current.firstName || first,
        lastName: current.lastName || rest.join(' '),
        address: current.address || String(saved.address_line || ''),
        barangay: current.barangay || String(saved.barangay || ''),
        city: current.city || String(saved.city || ''),
        province: current.province || String(saved.province || ''),
        zip: current.zip || String(saved.zip || ''),
      }))
    })
  }, [])
  const bind = (key: keyof CheckoutInfo) => ({ value: info[key], onChange: (event: ChangeEvent<HTMLInputElement>) => setInfo({ ...info, [key]: event.target.value }) })
  const subtotal = product.prices[size] * quantity
  const discount = Math.round(subtotal * 0.15 * 100) / 100
  const shipping = subtotal >= 1500 ? 0 : 150
  const total = subtotal - discount + shipping
  const submit = async () => {
    const required: Array<[keyof CheckoutInfo, string]> = [['firstName', 'first name'], ['lastName', 'last name'], ['phone', 'mobile number'], ['address', 'address'], ['barangay', 'barangay'], ['city', 'city / municipality'], ['province', 'province'], ['zip', 'ZIP code']]
    const missing = required.find(([key]) => !info[key].trim())
    if (missing) { setError(`Please enter your ${missing[1]}.`); return }
    setSaving(true); setError('')
    try {
      const result = await subscribeToCoffee(product, size, quantity, frequency, info)
      setDone({ order_number: result.order_number, total_amount: Number(result.total_amount), next_delivery_date: result.next_delivery_date })
      onDone()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not start your subscription.') }
    finally { setSaving(false) }
  }
  return <div className="modal-shell"><Card className="product-modal"><div className="modal-head"><div><span>SUBSCRIBE & SAVE</span><h2>{done ? 'Subscription started' : product.name}</h2></div><button onClick={onClose}><X /></button></div>
    {done ? <>
      <div className="order-detail-line"><span>First order</span><strong>{done.order_number}</strong></div>
      <div className="order-detail-line"><span>First delivery total (Cash on Delivery)</span><strong>{peso(done.total_amount)}</strong></div>
      <div className="order-detail-line"><span>Next delivery</span><strong>{new Date(`${done.next_delivery_date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}</strong></div>
      <p style={{ margin: '14px 0', fontSize: 11 }}>Your first bag is being prepared now. Later deliveries are created by our team when they are due. You can pause, skip or cancel any time in your account.</p>
      <Button onClick={() => { onClose(); nav('account', 'subscriptions') }}>View my subscriptions</Button>
    </> : <>
      <div className="order-detail-line"><span>{size} × {quantity} · {frequencyLabel(frequency)}</span><strong>{peso(subtotal)}</strong></div>
      <div className="order-detail-line"><span>Subscribe & Save 15%</span><strong>−{peso(discount)}</strong></div>
      <div className="order-detail-line"><span>Delivery</span><strong>{shipping ? peso(shipping) : 'Free'}</strong></div>
      <div className="order-detail-line"><span>First delivery total (Cash on Delivery)</span><strong>{peso(total)}</strong></div>
      <h3>Delivery address</h3>
      <div className="form-grid" style={{ marginTop: 10 }}><Field label="Mobile Number" {...bind('phone')} /><Field label="First Name" {...bind('firstName')} /><Field label="Last Name" {...bind('lastName')} /><Field label="Address" wide {...bind('address')} /><Field label="Barangay" {...bind('barangay')} /><Field label="City / Municipality" {...bind('city')} /><Field label="Province" {...bind('province')} /><Field label="ZIP" {...bind('zip')} /></div>
      {error && <small className="error checkout-error">{error}</small>}
      <p style={{ margin: '12px 0', fontSize: 10 }}>The 15% discount applies to every delivery. You can pause, skip or cancel any time.</p>
      <Button variant="accent" disabled={saving} onClick={() => void submit()}>{saving ? 'Starting…' : 'Start subscription'}</Button>
    </>}
  </Card></div>
}

function OptionSet({ label, options, value, setValue }: { label: string; options: string[]; value: string; setValue: (value: string) => void }) {
  return <div className="option-set"><strong>{label}</strong><div>{options.map((option) => <button className={value === option ? 'active' : ''} onClick={() => setValue(option)} key={option}>{option}</button>)}</div></div>
}

function CartDrawer({ cart, close, update, remove, user }: { cart: CartItem[]; close: () => void; update: (index: number, delta: number) => void; remove: (index: number) => void; user: string | null }) {
  const subtotal = cart.reduce((sum, item) => sum + item.product.prices[item.size] * item.quantity, 0)
  return <div className="drawer-shell" onClick={close}><div className="drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-head"><div><span>YOUR CART</span><h2>{cart.length ? `${cart.length} item${cart.length > 1 ? 's' : ''}` : 'Your cart is empty'}</h2></div><button onClick={close}><X /></button></div><div className="drawer-items">{cart.length === 0 && <div className="empty-state"><ShoppingBag size={40} /><p>Add locally grown coffee beans to begin your order.</p><Button onClick={() => { close(); nav('shop') }}>Browse Coffee</Button></div>}{cart.map((item, index) => <div className="cart-line" key={`${item.product.id}-${item.size}`}><ProductImage product={item.product} /><div><strong>{item.product.name}</strong><small>{item.size} · Whole Bean</small><span>{peso(item.product.prices[item.size])}</span><div className="stepper"><button onClick={() => update(index, -1)}><Minus size={13} /></button><span>{item.quantity}</span><button onClick={() => update(index, 1)}><Plus size={13} /></button></div></div><button onClick={() => remove(index)}><X size={16} /></button></div>)}</div>{cart.length > 0 && <div className="drawer-total"><div><span>Subtotal</span><strong>{peso(subtotal)}</strong></div><div><span>Delivery</span><strong>{subtotal >= 1500 ? 'Free' : '₱150'}</strong></div><p>{user ? 'Secure checkout is ready.' : 'Sign in is required to continue to checkout.'}</p><Button onClick={() => { close(); nav(user ? 'checkout' : 'signin') }}>Checkout · {peso(subtotal + (subtotal >= 1500 ? 0 : 150))}</Button></div>}</div></div>
}

const addressOptions: Record<string, Record<string, string[]>> = {
  'Metro Manila': {
    'Quezon City': ['Bagong Pag-asa', 'Commonwealth', 'Diliman', 'Holy Spirit', 'San Isidro'],
    'City of Manila': ['Ermita', 'Malate', 'Paco', 'Pandacan', 'Sampaloc'],
    'Makati City': ['Bel-Air', 'Poblacion', 'San Antonio', 'San Lorenzo', 'Urdaneta'],
    'Pasig City': ['Kapitolyo', 'Maybunga', 'Ortigas Center', 'San Antonio', 'Ugong'],
  },
  Benguet: {
    'Baguio City': ['Bakakeng Central', 'Camp 7', 'Engineers Hill', 'Loakan Proper', 'Session Road Area'],
    'La Trinidad': ['Alapang', 'Balili', 'Betag', 'Pico', 'Poblacion'],
  },
  Batangas: {
    'Batangas City': ['Alangilan', 'Balagtas', 'Kumintang Ibaba', 'Poblacion', 'Santa Rita'],
    'Lipa City': ['Balintawak', 'Marawoy', 'Mataas na Lupa', 'Poblacion', 'Sabang'],
  },
  Cebu: {
    'Cebu City': ['Banilad', 'Guadalupe', 'Lahug', 'Mabolo', 'Talamban'],
    'Mandaue City': ['Alang-alang', 'Banilad', 'Cabancalan', 'Centro', 'Subangdaku'],
  },
  'Davao del Sur': {
    'Davao City': ['Agdao', 'Buhangin', 'Matina Aplaya', 'Poblacion', 'Talomo'],
    'Digos City': ['Aplaya', 'Cogon', 'Matti', 'San Jose', 'Zone 1'],
  },
}

function AuthPage({ mode, onSignIn }: { mode: 'signin' | 'register'; onSignIn: (name: string) => void }) {
  const [form, setForm] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [show, setShow] = useState(false)
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState('')
  const [agree, setAgree] = useState(false)
  const fields = mode === 'register' ? [['name', 'Full Name'], ['email', 'Email Address'], ['phone', 'Mobile Number'], ['address', 'House number and street'], ['province', 'Province'], ['city', 'City / Municipality'], ['barangay', 'Barangay'], ['zip', 'ZIP Code'], ['password', 'Password'], ['confirm', 'Confirm Password']] : [['email', 'Email'], ['password', 'Password']]
  const cities = form.province ? Object.keys(addressOptions[form.province] || {}) : []
  const barangays = form.province && form.city ? addressOptions[form.province]?.[form.city] || [] : []
  const updateForm = (key: string, value: string) => {
    const next = { ...form, [key]: value }
    if (key === 'province') { next.city = ''; next.barangay = '' }
    if (key === 'city') next.barangay = ''
    setForm(next)
    if (errors[key]) setErrors({ ...errors, [key]: '' })
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string> = {}
    fields.forEach(([key, label]) => { if (!form[key]?.trim()) next[key] = `${label} is required.` })
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.'
    if (mode === 'register' && form.name && form.name.trim().split(/\s+/).length < 2) next.name = 'Enter your first and last name.'
    if (mode === 'register' && form.phone && !/^9\d{9}$/.test(form.phone)) next.phone = 'Enter 10 digits beginning with 9.'
    if (mode === 'register' && form.zip && !/^\d{4}$/.test(form.zip)) next.zip = 'Enter a valid 4-digit Philippine ZIP code.'
    if (mode === 'register' && form.password && form.password.length < 8) next.password = 'Password must be at least 8 characters.'
    if (mode === 'register' && form.password !== form.confirm) next.confirm = 'Passwords do not match.'
    if (mode === 'register' && !agree) next.agree = 'You must agree before creating an account.'
    setErrors(next)
    if (Object.keys(next).length === 0) {
      setSubmitting(true)
      setAuthError('')
      if (mode === 'register') {
        const { error } = await registerCustomer(form as Parameters<typeof registerCustomer>[0])
        setSubmitting(false)
        if (error) { setAuthError(error.message); return }
        setSuccess(true)
        setTimeout(() => nav('signin'), 1400)
      } else {
        const { data, error } = await signInCustomer(form.email, form.password)
        setSubmitting(false)
        if (error || !data.user) { setAuthError(error?.message || 'Unable to sign in.'); return }
        onSignIn(data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'Customer')
      }
    }
  }
  return <main className="auth-page"><Card className={`auth-card ${mode === 'register' ? 'register-card' : ''}`}><Logo /><Title eyebrow={mode === 'register' ? 'JOIN KAPE ALPAS' : 'WELCOME BACK'} subtitle={mode === 'register' ? 'Save your delivery details for a faster checkout.' : undefined}>{mode === 'register' ? 'Create your account' : 'Sign in to your account'}</Title>{success && <div className="success-message"><CheckCircle2 size={18} /> Account created. Check your email if confirmation is required.</div>}{authError && <div className="auth-error"><X size={17} /> {authError}</div>}<form onSubmit={submit}><div className={mode === 'register' ? 'registration-grid' : ''}>{fields.map(([key, label]) => <label className={`form-field register-${key}`} key={key}><span>{label}</span>{['province', 'city', 'barangay'].includes(key) ? <Select value={form[key] || ''} disabled={(key === 'city' && !form.province) || (key === 'barangay' && !form.city)} onChange={(event) => updateForm(key, event.target.value)}><option value="">{key === 'province' ? 'Select province' : key === 'city' ? 'Select city or municipality' : 'Select barangay'}</option>{(key === 'province' ? Object.keys(addressOptions) : key === 'city' ? cities : barangays).map((option) => <option key={option}>{option}</option>)}</Select> : key === 'phone' ? <div className="phone-field"><span>+63</span><Input inputMode="numeric" maxLength={10} placeholder="917 123 4567" value={form.phone || ''} onChange={(event) => updateForm('phone', event.target.value.replace(/\D/g, ''))} /></div> : <div className="password-wrap"><Input autoComplete={key === 'password' ? 'new-password' : undefined} inputMode={key === 'zip' ? 'numeric' : undefined} maxLength={key === 'zip' ? 4 : undefined} placeholder={key === 'name' ? 'Juan Dela Cruz' : key === 'email' ? 'juan@example.com' : key === 'address' ? '24 Mabini Street' : ''} type={key === 'password' || key === 'confirm' ? (show ? 'text' : 'password') : key === 'email' ? 'email' : 'text'} value={form[key] || ''} onChange={(event) => updateForm(key, key === 'zip' ? event.target.value.replace(/\D/g, '') : event.target.value)} />{(key === 'password') && <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>}</div>}{key === 'password' && mode === 'register' && <div className="password-guide"><span className={form.password?.length >= 8 ? 'met' : ''}><Check size={11} /> At least 8 characters</span><span className={/[A-Za-z]/.test(form.password || '') && /\d/.test(form.password || '') ? 'met' : ''}><Check size={11} /> Letters and numbers recommended</span></div>}{errors[key] && <small className="error">{errors[key]}</small>}</label>)}</div><div className="form-options"><label><input type="checkbox" checked={mode === 'register' ? agree : undefined} onChange={mode === 'register' ? (event) => { setAgree(event.target.checked); setErrors({ ...errors, agree: '' }) } : undefined} /> {mode === 'register' ? 'I agree to the Terms and Conditions' : 'Remember me'}</label>{mode === 'signin' && <button type="button" onClick={() => nav('info')}>Forgot password?</button>}</div>{errors.agree && <small className="error agreement-error">{errors.agree}</small>}<Button type="submit" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'register' ? 'Create Account' : 'Sign In'}</Button></form><div className="auth-switch">{mode === 'register' ? 'Already have an account?' : "Don't have an account?"} <button onClick={() => nav(mode === 'register' ? 'signin' : 'register')}>{mode === 'register' ? 'Sign In' : 'Register'}</button></div>{mode === 'signin' && <div className="admin-entry"><span>ORGANIZATION PERSONNEL</span><Button variant="outline" onClick={() => nav('admin-login')}><ShieldCheck size={17} /> Sign in as an Admin</Button><small>Admin accounts are created or approved only through a secure, super-admin-controlled process.</small></div>}</Card></main>
}

const emptyCheckoutInfo: CheckoutInfo = { email: '', phone: '', firstName: '', lastName: '', address: '', barangay: '', city: '', province: '', zip: '' }

function CheckoutPage({ cart, complete }: { cart: CartItem[]; complete: (info: CheckoutInfo, payment: string) => Promise<void> }) {
  const [info, setInfo] = useState<CheckoutInfo>(emptyCheckoutInfo)
  // Pre-fill from the details the customer saved when registering (only fills empty boxes).
  useEffect(() => {
    getCurrentSession().then((session) => {
      if (!session) return
      const meta = session.user.user_metadata || {}
      const [first = '', ...rest] = String(meta.full_name || '').split(' ')
      const saved = meta.delivery_address || {}
      setInfo((current) => ({
        email: current.email || session.user.email || '',
        phone: current.phone || String(meta.phone || ''),
        firstName: current.firstName || first,
        lastName: current.lastName || rest.join(' '),
        address: current.address || String(saved.address_line || ''),
        barangay: current.barangay || String(saved.barangay || ''),
        city: current.city || String(saved.city || ''),
        province: current.province || String(saved.province || ''),
        zip: current.zip || String(saved.zip || ''),
      }))
    })
  }, [])
  const bind = (key: keyof CheckoutInfo) => ({ value: info[key], onChange: (event: ChangeEvent<HTMLInputElement>) => setInfo({ ...info, [key]: event.target.value }) })
  const [step, setStep] = useState(1)
  const [payment, setPayment] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const items = cart
  const subtotal = items.reduce((sum, item) => sum + item.product.prices[item.size] * item.quantity, 0)
  const delivery = subtotal >= 1500 || items.length === 0 ? 0 : 150
  const next = async () => {
    if (!items.length) { setError('Your cart is empty. Add a coffee first.'); return }
    if (step === 1) {
      const required: Array<[keyof CheckoutInfo, string]> = [['firstName', 'first name'], ['lastName', 'last name'], ['phone', 'mobile number'], ['address', 'address'], ['barangay', 'barangay'], ['city', 'city / municipality'], ['province', 'province'], ['zip', 'ZIP code']]
      const missing = required.find(([key]) => !info[key].trim())
      if (missing) { setError(`Please enter your ${missing[1]}.`); return }
    }
    if (step < 3) setError('')
    if (step === 3 && !payment) { setError('Select a payment method to place your order.'); return }
    if (step === 3) {
      setSubmitting(true)
      setError('')
      try { await complete(info, payment) } catch (reason) { setError(reason instanceof Error ? reason.message : 'Order could not be created.'); setSubmitting(false) }
    } else setStep(step + 1)
  }
  const paymentOptions = [['GCash', 'Online payments are coming soon', false], ['Maya', 'Online payments are coming soon', false], ['Credit / Debit Card', 'Online payments are coming soon', false], ['Cash on Delivery', 'Pay when your order arrives', true]] as const
  return <main className="checkout-page"><button className="back-link" onClick={() => nav('shop')}><ArrowLeft size={16} /> Continue shopping</button><div className="checkout-steps">{['Information', 'Delivery', 'Payment'].map((label, index) => <div className={step >= index + 1 ? 'active' : ''} key={label}><span>{step > index + 1 ? <Check size={14} /> : index + 1}</span>{label}</div>)}</div><div className="checkout-layout"><Card className="checkout-form"><h1>{step === 1 ? 'Contact & Delivery Information' : step === 2 ? 'Choose Delivery Method' : 'Payment Method'}</h1>{step === 1 && <div className="form-grid"><Field label="Email" {...bind('email')} /><Field label="Mobile Number" {...bind('phone')} /><Field label="First Name" {...bind('firstName')} /><Field label="Last Name" {...bind('lastName')} /><Field label="Address" wide {...bind('address')} /><Field label="Barangay" {...bind('barangay')} /><Field label="City / Municipality" {...bind('city')} /><Field label="Province" {...bind('province')} /><Field label="ZIP" {...bind('zip')} /></div>}{step === 1 && error && <small className="error checkout-error">{error}</small>}{step === 2 && <div className="choice-list"><Choice selected title="Standard Delivery" text="₱150 · free on orders over ₱1,500" icon={<Truck />} /><Choice title="Express Delivery" text="Coming soon" icon={<Zap />} /></div>}{step === 3 && <div className="choice-list">{paymentOptions.map(([title, text, available]) => <button type="button" disabled={!available} className={`${payment === title ? 'choice selected' : 'choice'}${!available ? ' unavailable' : ''}`} key={title} onClick={() => { setPayment(title); setError('') }}><CreditCard /><span><strong>{title}</strong><small>{text}</small></span>{!available ? <em>Coming soon</em> : <i />}</button>)}{error && <small className="error checkout-error">{error}</small>}</div>}<div className="checkout-buttons">{step > 1 && <Button variant="outline" onClick={() => { setError(''); setStep(step - 1) }}>Back</Button>}<Button onClick={next} disabled={submitting}>{submitting ? 'Creating order…' : step === 3 ? 'Place Order' : 'Continue'} {!submitting && <ArrowRight size={16} />}</Button></div></Card><OrderSummary items={items} subtotal={subtotal} delivery={delivery} /></div></main>
}

function Field({ label, wide = false, value, onChange }: { label: string; wide?: boolean; value?: string; onChange?: (event: ChangeEvent<HTMLInputElement>) => void }) { return <label className={`form-field ${wide ? 'wide' : ''}`}><span>{label}</span><Input {...(onChange ? { value: value ?? '', onChange } : {})} /></label> }
function Choice({ selected, title, text, icon }: { selected?: boolean; title: string; text: string; icon: ReactNode }) { return <button className={selected ? 'choice selected' : 'choice'}>{icon}<span><strong>{title}</strong><small>{text}</small></span><i /></button> }
function OrderSummary({ items, subtotal, delivery }: { items: CartItem[]; subtotal: number; delivery: number }) { return <Card className="order-summary"><h2>Order Summary</h2>{items.map((item) => <div className="summary-item" key={item.product.id}><ProductImage product={item.product} /><span><strong>{item.product.name}</strong><small>{item.size} · Qty {item.quantity}</small></span><b>{peso(item.product.prices[item.size] * item.quantity)}</b></div>)}<dl><dt>Subtotal</dt><dd>{peso(subtotal)}</dd><dt>Delivery</dt><dd>{delivery ? peso(delivery) : 'Free'}</dd><dt>Total</dt><dd>{peso(subtotal + delivery)}</dd></dl></Card> }

function ConfirmationPage({ orderNumber = 'KA-2026-0001' }: { orderNumber?: string }) { return <main className="confirmation"><CheckCircle2 size={58} /><div className="eyebrow">ORDER CONFIRMED</div><h1>Thank you for your order!</h1><p>Your beans are queued for roasting and preparation.</p><Card><div className="confirmation-meta"><span><small>ORDER NUMBER</small><strong>{orderNumber}</strong></span><span><small>STATUS</small><strong>Order received</strong></span></div><div className="address"><MapPin /><span><strong>Delivery address</strong><small>Saved customer delivery address</small></span></div><h2>What happens next?</h2><ol>{['Order confirmed', 'Roasting & preparation', 'Packing', 'On its way'].map((item, index) => <li className={index === 0 ? 'done' : ''} key={item}><span>{index === 0 ? <Check size={14} /> : index + 1}</span><div><strong>{item}</strong><small>{index === 0 ? 'We received your order.' : 'Follow each step under Track Order.'}</small></div></li>)}</ol></Card><div><Button onClick={() => nav('tracking')}>Track Order</Button><Button variant="outline" onClick={() => nav('shop')}>Continue Shopping</Button></div></main> }

const ORDER_STATUS: Record<string, { label: string; tone: 'amber' | 'green' | 'red' | 'gray'; step: number }> = {
  pending: { label: 'Pending', tone: 'amber', step: 0 },
  confirmed: { label: 'Confirmed', tone: 'amber', step: 0 },
  processing: { label: 'Processing', tone: 'amber', step: 1 },
  ready_for_delivery: { label: 'Packed', tone: 'amber', step: 2 },
  shipped: { label: 'Shipped', tone: 'amber', step: 3 },
  delivered: { label: 'Delivered', tone: 'green', step: 4 },
  cancelled: { label: 'Cancelled', tone: 'gray', step: 0 },
  refunded: { label: 'Refunded', tone: 'gray', step: 0 },
}
const statusInfo = (status: string) => ORDER_STATUS[status] ?? { label: status, tone: 'gray' as const, step: 0 }
// Must match the rules inside the database function admin_update_order_status.
const NEXT_STATUSES: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_for_delivery', 'cancelled'],
  ready_for_delivery: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
}
const orderDate = (iso: string) => new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
const orderDateTime = (iso: string) => `${orderDate(iso)} · ${new Date(iso).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}`

function TrackingPage({ id }: { id?: string }) {
  const [order, setOrder] = useState<MyOrder | null | undefined>(undefined)
  const [error, setError] = useState('')
  const [reviewProduct, setReviewProduct] = useState<{ id: string; name: string } | null>(null)
  useEffect(() => {
    fetchMyOrders()
      .then((list) => setOrder((id ? list.find((item) => item.id === id) : list[0]) ?? null))
      .catch((reason) => { setError(reason instanceof Error ? reason.message : 'Could not load this order.'); setOrder(null) })
  }, [id])
  const back = <button className="back-link" onClick={() => nav('account')}><ArrowLeft size={16} /> Back to Account</button>
  if (order === undefined) return <main className="tracking-page">{back}<p>Loading your order…</p></main>
  if (!order) return <main className="tracking-page">{back}<Card><h2>Order not found</h2><p>{error || 'We could not find this order in your account.'}</p></Card></main>
  const info = statusInfo(order.status)
  const ended = order.status === 'cancelled' || order.status === 'refunded'
  const address = order.shipping_address || {}
  return <main className="tracking-page">{back}<div className="tracking-head"><div><span>ORDER</span><h1>{order.order_number}</h1><small>Placed {orderDate(order.placed_at)}</small></div><div><Badge tone={info.tone}>{info.label}</Badge><strong>{peso(Number(order.total_amount))}</strong></div></div><div className="tracking-layout"><Card><h2>Delivery Status</h2>{ended ? <p>{order.status === 'cancelled' ? 'This order was cancelled, so it will not be prepared or shipped. If you have questions, please contact Kape Alpas.' : 'This order was refunded. If you have questions about your refund, please contact Kape Alpas.'}</p> : <div className="timeline">{['Order Placed', 'Processing', 'Packed', 'Shipped', 'Delivered'].map((title, index) => <div className={index <= info.step ? 'current' : ''} key={title}><span>{index <= info.step ? <Check size={14} /> : index + 1}</span><div><strong>{title}</strong><small>{index === 0 ? orderDateTime(order.placed_at) : index < info.step ? 'Completed' : index === info.step ? 'Current status' : 'Pending'}</small></div></div>)}</div>}</Card><div><Card className="delivery-card"><MapPin /><div><strong>Delivery Address</strong><p>{address.recipient_name}<br />{address.address_line1}, Barangay {address.barangay}<br />{address.city} {address.postal_code}, {address.province}</p></div></Card><Card><h2>Items in this Order</h2>{order.order_items.map((item, index) => { const product = products.find((p) => p.name === item.product_name); const canReview = order.status === 'delivered' && Boolean(product?.uuid); return <div className="summary-item" key={index}>{product ? <ProductImage product={product} /> : <div className="product-image" />}<span><strong>{item.product_name}</strong><small>{item.variant_label} · Qty {item.quantity}</small>{canReview && <Button variant="outline" onClick={() => setReviewProduct({ id: product!.uuid!, name: product!.name })}>Write a review</Button>}</span><b>{peso(Number(item.line_total))}</b></div> })}<div className="total-line"><strong>Total</strong><strong>{peso(Number(order.total_amount))}</strong></div></Card><Button variant="outline" onClick={() => nav('shop')}>Shop More Coffee</Button></div></div>{reviewProduct && <ReviewDialog product={reviewProduct} onClose={() => setReviewProduct(null)} onDone={() => setReviewProduct(null)} />}</main>
}

function ReviewDialog({ product, onClose, onDone }: { product: { id: string; name: string }; onClose: () => void; onDone: () => void }) {
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!body.trim()) { setError('Please write a short comment about the coffee.'); return }
    setSaving(true); setError('')
    try { await submitReview(product.id, rating, title, body); onDone() } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not submit your review.') } finally { setSaving(false) }
  }
  return <div className="modal-shell"><Card className="review-modal"><div className="modal-head"><div><span>YOUR REVIEW</span><h2>{product.name}</h2></div><button type="button" onClick={onClose}><X /></button></div><form onSubmit={submit}><label className="form-field"><span>Rating</span><Select value={String(rating)} onChange={(event) => setRating(Number(event.target.value))}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Average</option><option value="2">2 — Needs improvement</option><option value="1">1 — Poor</option></Select></label><label className="form-field"><span>Title (optional)</span><Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Fresh and flavorful" /></label><label className="form-field"><span>Your review</span><textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Tell us what you thought about this coffee." rows={5} required /></label>{error && <div className="auth-error"><X size={17} /> {error}</div>}<p className="review-note">Your review appears automatically after submission. Kape Alpas may hide reviews that violate the review rules.</p><div className="modal-actions"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={saving}>{saving ? 'Submitting…' : 'Submit review'}</Button></div></form></Card></div>
}

function AccountPage({ initialTab }: { initialTab?: string }) {
  const [tab, setTab] = useState(initialTab || 'My Orders')
  const [mySubs, setMySubs] = useState<SubscriptionRow[] | null>(null)
  const [subsError, setSubsError] = useState('')
  const [subsNote, setSubsNote] = useState('')
  const [subsBusy, setSubsBusy] = useState('')
  const [confirmCancel, setConfirmCancel] = useState('')
  const loadSubs = () => { fetchMySubscriptions().then((rows) => { setMySubs(rows); setSubsError('') }).catch((reason) => { setSubsError(reason instanceof Error ? reason.message : 'Could not load your subscriptions.'); setMySubs([]) }) }
  useEffect(() => { loadSubs() }, [])
  const changeSub = async (action: 'pause' | 'resume' | 'skip' | 'cancel', id: string) => {
    setSubsBusy(id); setSubsError(''); setSubsNote(''); setConfirmCancel('')
    try {
      await changeMySubscription(action, id)
      setSubsNote(action === 'pause' ? 'Subscription paused.' : action === 'resume' ? 'Subscription resumed.' : action === 'skip' ? 'Your next delivery was skipped.' : 'Subscription cancelled.')
      loadSubs()
    } catch (reason) { setSubsError(reason instanceof Error ? reason.message : 'Could not change your subscription.') }
    finally { setSubsBusy('') }
  }
  const [myOrders, setMyOrders] = useState<MyOrder[] | null>(null)
  const [ordersError, setOrdersError] = useState('')
  const [account, setAccount] = useState<{ name: string; email: string; phone: string }>({ name: '', email: '', phone: '' })
  useEffect(() => {
    getCurrentSession().then((session) => {
      if (!session) return
      const metadata = (session.user.user_metadata || {}) as { full_name?: string; phone?: string }
      setAccount({ name: metadata.full_name || '', email: session.user.email || '', phone: metadata.phone || '' })
    })
    fetchMyOrders()
      .then(setMyOrders)
      .catch((reason) => { setOrdersError(reason instanceof Error ? reason.message : 'Could not load your orders.'); setMyOrders([]) })
  }, [])
  return <main className="account-page"><Title eyebrow="CUSTOMER ACCOUNT">{account.name ? `Hello, ${account.name.split(' ')[0]}` : 'Hello'}</Title><div className="account-tabs">{['My Orders', 'Subscriptions', 'Addresses', 'Profile'].map((item) => <button className={tab === item ? 'active' : ''} onClick={() => setTab(item)} key={item}>{item}</button>)}</div>{tab === 'My Orders' && <div className="account-list">{myOrders === null ? <Card><div><strong>Loading your orders…</strong></div></Card> : ordersError ? <Card><div><strong>We couldn’t load your orders</strong><small>{ordersError}</small></div></Card> : myOrders.length === 0 ? <Card><div><strong>No orders yet</strong><small>Your orders will appear here after checkout.</small></div><Button variant="outline" onClick={() => nav('shop')}>Shop Coffee</Button></Card> : myOrders.map((order) => <Card key={order.id}><div><strong>{order.order_number}</strong><small>{orderDate(order.placed_at)} · {order.order_items.length} {order.order_items.length === 1 ? 'product' : 'products'}</small></div><Badge tone={statusInfo(order.status).tone}>{statusInfo(order.status).label}</Badge><b>{peso(Number(order.total_amount))}</b><Button variant="outline" onClick={() => nav('tracking', order.id)}>Track</Button></Card>)}</div>}{tab === 'Subscriptions' && <div className="account-list">{subsError && <div className="auth-error"><X size={17} /> {subsError}</div>}{subsNote && <small style={{ color: 'var(--muted)', fontSize: 11 }}>{subsNote}</small>}{mySubs === null ? <Card><div><strong>Loading your subscriptions…</strong></div></Card> : mySubs.length === 0 ? <Card><div><strong>No subscriptions yet</strong><small>Choose a coffee, switch on Subscribe & Save on its page, and pick how often you want it.</small></div><Button variant="outline" onClick={() => nav('shop')}>Shop Coffee</Button></Card> : mySubs.map((sub) => { const bag = sub.product_variants; const gross = Number(bag?.price ?? 0) * sub.quantity; const busy = subsBusy === sub.id; const tone = sub.status === 'active' ? 'green' : sub.status === 'paused' ? 'amber' : 'gray'; return <Card key={sub.id}><div><strong>{bag?.products?.name ?? 'Coffee'} · {bag?.size_grams}g × {sub.quantity}</strong><small>{frequencyLabel(sub.frequency)}{sub.next_delivery_date && sub.status !== 'cancelled' ? ` · Next delivery ${new Date(`${sub.next_delivery_date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}` : ''}</small></div><Badge tone={tone}>{sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}</Badge><b>{peso(Math.round(gross * 0.85 * 100) / 100)}</b>{sub.status === 'cancelled' ? <span /> : <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{sub.status === 'active' && <Button variant="outline" disabled={busy} onClick={() => void changeSub('skip', sub.id)}>Skip next</Button>}{sub.status === 'active' && <Button variant="outline" disabled={busy} onClick={() => void changeSub('pause', sub.id)}>Pause</Button>}{sub.status === 'paused' && <Button variant="outline" disabled={busy} onClick={() => void changeSub('resume', sub.id)}>Resume</Button>}{confirmCancel === sub.id ? <Button variant="danger" disabled={busy} onClick={() => void changeSub('cancel', sub.id)}>Confirm cancel</Button> : <Button variant="outline" disabled={busy} onClick={() => setConfirmCancel(sub.id)}>Cancel</Button>}</div>}</Card> })}{mySubs && mySubs.length > 0 && <small style={{ color: 'var(--muted)', fontSize: 10 }}>Prices shown are per delivery with 15% off, before delivery fee. Payment is Cash on Delivery.</small>}</div>}{tab === 'Addresses' && (() => { const last = myOrders?.find((order) => order.shipping_address)?.shipping_address; return <Card className="profile-card"><MapPin /><div><strong>{last ? 'Last delivery address used' : 'No address yet'}</strong><p>{last ? [last.recipient_name, last.address_line1, last.barangay, last.city, last.province, last.postal_code].filter(Boolean).join(', ') : 'You will enter your delivery address at checkout.'}</p><small>Addresses are entered at checkout. Saving several addresses is coming soon.</small></div></Card> })()}{tab === 'Profile' && <Card className="profile-form"><div className="form-grid"><Field label="Full Name" value={account.name} onChange={() => {}} /><Field label="Email" value={account.email} onChange={() => {}} /><Field label="Phone Number" value={account.phone} onChange={() => {}} /></div><p style={{ marginTop: 12, fontSize: 11 }}>Your details are shown here for reference. Editing your profile is coming soon.</p></Card>}</main>
}

function ContentPage({ type }: { type: string }) {
  const collection = type === 'collections'
  return <main className="content-page"><Title eyebrow={collection ? 'CURATED FOR YOU' : type === 'subscribe' ? '15% OFF EVERY DELIVERY' : 'OUR STORY'}>{collection ? 'Coffee Collections' : type === 'subscribe' ? 'Subscribe & Save' : type === 'info' ? 'Customer Information' : 'Rooted in Philippine Highlands'}</Title>{collection ? <div className="collection-grid">{Object.entries(SHOP_COLLECTIONS).map(([key, item], index) => <button key={key} className="collection-card" style={{ backgroundPosition: `${20 + index * 32}% center` }} onClick={() => nav('shop', key)}><span><strong>{item.title}</strong><small>{item.subtitle}</small><b>Shop collection <ArrowRight size={14} /></b></span></button>)}</div> : <Card className="prose"><Coffee size={34} /><h2>{type === 'subscribe' ? 'Fresh beans on your schedule' : type === 'info' ? 'Policies, service, and support' : 'Coffee that supports local communities'}</h2><p>{type === 'subscribe' ? 'Choose any available beans, grind, size, and quantity. Subscribers save 15% on every delivery (every 2 weeks, monthly, or every 2 months) and may pause, skip, or cancel from their account at any time. Payment is Cash on Delivery.' : type === 'info' ? 'Orders are prepared after confirmation. Refund requests, account support, wholesale inquiries, and delivery questions are handled by our Kape Alpas team. Contact hello@kapealpas.ph for assistance.' : 'Kape Alpas works with partner farms and cooperatives in Benguet, Sagada, Batangas, and Kalinga. We source Philippine-grown beans and roast them in scheduled small batches for nationwide delivery.'}</p><Button onClick={() => nav(type === 'subscribe' ? 'shop' : 'collections')}>{type === 'subscribe' ? 'Choose Your Coffee' : 'Explore Our Coffee'}</Button></Card>}</main>
}

function AdminLogin({ onSignIn }: { onSignIn: () => void }) {
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const result = await signInAdmin(email, password)
    setSubmitting(false)
    if (result.error || !result.data.user) { setError(result.error?.message || 'Unable to verify admin access.'); return }
    onSignIn()
  }
  return <main className="admin-login"><section><Logo admin /><div className="admin-login-copy"><span>KAPE ALPAS</span><h1>Admin Portal</h1><p>Organization-level management for Philippine specialty coffee products, inventory, orders, customers, users, and sales reports.</p></div><small>Secured · Organization-scoped · Kape Alpas only</small></section><section><form onSubmit={submit}><Badge>Kape Alpas Organization</Badge><Title subtitle="Access is restricted to authorized Kape Alpas personnel.">Sign in to Admin</Title><div className="admin-security-note"><ShieldCheck size={17} /><span><strong>Controlled access</strong><small>Admin accounts must be provisioned or approved by a super admin.</small></span></div>{error && <div className="auth-error"><X size={17} /> {error}</div>}<label className="form-field"><span>Email</span><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@kapealpas.ph" required /></label><label className="form-field"><span>Password</span><div className="password-wrap"><Input type={show ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label><Button disabled={submitting}>{submitting ? 'Verifying access…' : 'Sign in to Admin Portal'}</Button><button type="button" className="text-link center" onClick={() => nav('home')}>Want to shop Kape Alpas coffee? Visit our storefront <ArrowRight size={14} /></button><p className="demo-hint">Only approved Kape Alpas organization administrators can continue.</p></form></section></main>
}

const adminItems = [
  ['admin-overview', 'Overview', LayoutDashboard], ['admin-products', 'Products', Coffee], ['admin-inventory', 'Inventory', Boxes],
  ['admin-orders', 'Orders', ShoppingCart], ['admin-subscriptions', 'Subscriptions', Clock3], ['admin-reviews', 'Reviews', Star], ['admin-suppliers', 'Suppliers', Building2], ['admin-customers', 'Customers', Users],
  ['admin-reports', 'Reports', BarChart3], ['admin-users', 'User Management', UserCog], ['admin-settings', 'Profile & Settings', Settings],
] as const

function AdminLayout({ route, onLogout }: { route: Route; onLogout: () => void }) {
  const [collapsed, setCollapsed] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [adminName, setAdminName] = useState('Admin')
  const [adminRole, setAdminRole] = useState('')
  useEffect(() => {
    // Show the real signed-in admin. The role comes from the organization_members table.
    getCurrentSession().then(async (session) => {
      if (!session) return
      const metadata = session.user.user_metadata || {}
      setAdminName(metadata.full_name || session.user.email?.split('@')[0] || 'Admin')
      const role = await getAdminRole(session.user.id)
      if (role) setAdminRole(role.charAt(0).toUpperCase() + role.slice(1))
    })
  }, [])
  const initials = adminName.split(' ').filter(Boolean).slice(0, 2).map((part: string) => part[0]).join('').toUpperCase() || 'A'
  const current = adminItems.find(([page]) => page === route.page)?.[1] || 'Overview'
  return <div className={collapsed ? 'admin-shell collapsed' : 'admin-shell'}><aside className="admin-sidebar"><div className="sidebar-top"><Logo admin compact={collapsed} /><button onClick={() => setCollapsed(!collapsed)}><Menu size={18} /></button></div><div className="org-card"><span><Store size={18} /></span>{!collapsed && <div><strong>Kape Alpas</strong><small>Organization 01</small></div>}</div><nav>{adminItems.map(([page, label, Icon]) => <button className={route.page === page ? 'active' : ''} key={page} onClick={() => nav(page)}><Icon size={19} /><span>{label}</span></button>)}</nav><div className="admin-user"><span className="avatar">{initials}</span>{!collapsed && <div><strong>{adminName}</strong><small>{adminRole || 'Organization member'}</small></div>}<button aria-label="Log out" onClick={() => setConfirmLogout(true)}><LogOut size={17} /></button></div></aside><div className="admin-main"><header className="admin-topbar"><div><span>Kape Alpas</span><b>›</b><strong>{current}</strong></div><div><AdminTopTools /><span className="avatar">{initials}</span></div></header><AdminPage page={route.page} id={route.id} /></div>{confirmLogout && <div className="modal-shell"><Card className="logout-modal"><span><LogOut size={22} /></span><h2>Log out of Admin Portal?</h2><p>Your secure organization session will end. You’ll need to sign in again to access Kape Alpas management tools.</p><div><Button variant="outline" onClick={() => setConfirmLogout(false)}>Stay Signed In</Button><Button variant="primary" onClick={onLogout}>Confirm Logout</Button></div></Card></div>}</div>
}

// Search text travels in the page address as "value~timestamp", so searching the same thing twice still works.
const searchKey = (id?: string) => {
  if (!id) return ''
  const cut = id.lastIndexOf('~')
  try { return decodeURIComponent(cut === -1 ? id : id.slice(0, cut)) } catch { return '' }
}

function AdminTopTools() {
  const { data: orderList, reload: reloadOrders } = useLoad(fetchAdminOrders)
  const { data: subList, reload: reloadSubs } = useLoad(fetchAdminSubscriptions)
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const searchBox = useRef<HTMLDivElement>(null)
  const bellBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const closeOutside = (event: MouseEvent) => {
      if (searchBox.current && !searchBox.current.contains(event.target as Node)) setSearchOpen(false)
      if (bellBox.current && !bellBox.current.contains(event.target as Node)) setBellOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    return () => document.removeEventListener('mousedown', closeOutside)
  }, [])

  const term = q.trim().toLowerCase()
  const productHits = term ? products.filter((product) => `${product.name} ${product.origin}`.toLowerCase().includes(term)).slice(0, 5) : []
  const orderHits = term ? (orderList ?? []).filter((order) => `${order.order_number} ${order.customers?.full_name ?? ''} ${order.customers?.email ?? ''}`.toLowerCase().includes(term)).slice(0, 5) : []
  const stamp = `~${Date.now()}`
  const reset = () => { setQ(''); setSearchOpen(false) }
  const goProduct = (name: string) => { nav('admin-products', encodeURIComponent(name) + stamp); reset() }
  const goOrder = (id: string) => { nav('admin-orders', id + stamp); reset() }
  const goFirst = () => { if (productHits[0]) goProduct(productHits[0].name); else if (orderHits[0]) goOrder(orderHits[0].id) }

  // What needs attention right now, worked out from live data. Nothing is stored, so there is no "read" state.
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const pending = (orderList ?? []).filter((order) => order.status === 'pending').length
  const due = (subList ?? []).filter((sub) => sub.status === 'active' && Boolean(sub.next_delivery_date) && String(sub.next_delivery_date) <= today).length
  const out = products.filter((product) => product.stock === 0).length
  const lowOnly = products.filter((product) => product.stock > 0 && product.stock <= product.lowThreshold).length
  const alerts: Array<{ text: string; page: string }> = []
  if (pending) alerts.push({ text: `${pending} ${pending === 1 ? 'order is' : 'orders are'} waiting for review`, page: 'admin-orders' })
  if (due) alerts.push({ text: `${due} subscription ${due === 1 ? 'delivery is' : 'deliveries are'} due`, page: 'admin-subscriptions' })
  if (out) alerts.push({ text: `${out} ${out === 1 ? 'coffee is' : 'coffees are'} out of stock`, page: 'admin-inventory' })
  if (lowOnly) alerts.push({ text: `${lowOnly} ${lowOnly === 1 ? 'coffee is' : 'coffees are'} running low`, page: 'admin-inventory' })

  return <>
    <div className="top-search" ref={searchBox}>
      <label><Search size={17} /><Input placeholder="Search products, orders..." value={q} onChange={(e) => { setQ(e.target.value); setSearchOpen(true) }} onFocus={() => setSearchOpen(true)} onKeyDown={(e) => { if (e.key === 'Enter') goFirst(); if (e.key === 'Escape') reset() }} /></label>
      {searchOpen && term && <div className="top-pop">
        {productHits.length > 0 && <><h4>Products</h4>{productHits.map((product) => <button key={product.name} onClick={() => goProduct(product.name)}><strong>{product.name}</strong><small>{product.origin}</small></button>)}</>}
        {orderHits.length > 0 && <><h4>Orders</h4>{orderHits.map((order) => <button key={order.id} onClick={() => goOrder(order.id)}><strong>{order.order_number}</strong><small>{order.customers?.full_name ?? 'Customer'} · {statusInfo(order.status).label} · {peso(Number(order.total_amount))}</small></button>)}</>}
        {productHits.length === 0 && orderHits.length === 0 && <p>{orderList === null ? 'Loading…' : 'No matching products or orders.'}</p>}
      </div>}
    </div>
    <div className="top-bell" ref={bellBox}>
      <button aria-label="Notifications" onClick={() => { if (!bellOpen) { reloadOrders(); reloadSubs() } setBellOpen(!bellOpen) }}><Bell size={19} />{alerts.length > 0 && <i />}</button>
      {bellOpen && <div className="top-pop right">
        <h4>Needs your attention</h4>
        {alerts.length === 0 ? <p>All caught up. Nothing needs attention right now.</p> : alerts.map((alert) => <button key={alert.text} onClick={() => { setBellOpen(false); nav(alert.page) }}>{alert.text}</button>)}
      </div>}
    </div>
  </>
}

function AdminPage({ page, id }: { page: string; id?: string }) {
  if (page === 'admin-overview') return <AdminOverview />
  if (page === 'admin-products') return <AdminProducts id={id} />
  if (page === 'admin-inventory') return <InventoryPage />
  if (page === 'admin-orders') return <AdminOrders id={id} />
  if (page === 'admin-subscriptions') return <AdminSubscriptions />
  if (page === 'admin-reviews') return <AdminReviews />
  if (page === 'admin-suppliers') return <AdminSuppliers />
  if (page === 'admin-customers') return <AdminCustomers />
  if (page === 'admin-reports') return <ReportsPage />
  if (page === 'admin-users') return <AdminUsers />
  return <SettingsPage />
}

function AdminHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) { return <div className="admin-page-head"><Title subtitle={subtitle}>{title}</Title><div>{children}</div></div> }

const COUNTED_ORDER = (order: AdminOrder) => order.status !== 'cancelled' && order.status !== 'refunded'
const CHART_COLORS = ['var(--espresso)', 'var(--caramel)', '#d4b495', '#8a6a4a']

function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    load().then((result) => { setData(result); setError('') }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not load data.'))
  }, [tick])
  return { data, error, reload: () => setTick((value) => value + 1) }
}

function AdminOverview() {
  const { data: allOrders, error } = useLoad(fetchAdminOrders)
  const { data: subscriptionStatuses } = useLoad(fetchAdminSubscriptionStatuses)
  const [range, setRange] = useState('All time')
  if (allOrders === null) return <div className="admin-content"><AdminHeader title="Dashboard" subtitle="Philippine specialty coffee management" /><Card><p>{error || 'Loading live dashboard…'}</p></Card></div>

  // Every real order that still counts. The 6-month trend always uses all of these.
  const countedOrders = allOrders.filter(COUNTED_ORDER)
  // The time filter only changes the sales numbers and charts. Pending Orders and Low-Stock Beans always show today's situation.
  const nowDate = new Date()
  const since = range === 'Last 3 months' ? new Date(nowDate.getFullYear(), nowDate.getMonth() - 2, 1) : range === 'This year' ? new Date(nowDate.getFullYear(), 0, 1) : null
  const orders = countedOrders.filter((order) => !since || new Date(order.placed_at) >= since)
  const sales = orders.reduce((sum, order) => sum + Number(order.total_amount), 0)
  const low = products.filter((product) => product.stock <= product.lowThreshold).length
  const out = products.filter((product) => product.stock === 0).length
  const pending = allOrders.filter((order) => order.status === 'pending').length
  const activeSubs = (subscriptionStatuses ?? []).filter((status) => status === 'active').length
  const pausedSubs = (subscriptionStatuses ?? []).filter((status) => status === 'paused').length

  const productTotals = products.map((product) => ({
    product,
    value: orders.flatMap((order) => order.order_items).filter((item) => item.product_name === product.name).reduce((sum, item) => sum + Number(item.line_total), 0),
  }))
  const best = [...productTotals].sort((a, b) => b.value - a.value)[0]
  const hasSales = Boolean(best && best.value > 0)
  const maxProduct = Math.max(1, ...productTotals.map((item) => item.value))

  const methodTotals = Object.entries(orders.reduce<Record<string, number>>((acc, order) => {
    const method = order.payments[0]?.payment_method || 'Unknown'
    acc[method] = (acc[method] || 0) + Number(order.total_amount)
    return acc
  }, {}))
  let running = 0
  const donutStops = methodTotals.map(([, value], index) => { const from = running / sales * 100; running += value; return `${CHART_COLORS[index % CHART_COLORS.length]} ${from}% ${running / sales * 100}%` }).join(', ')

  const now = new Date()
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    return { key: `${date.getFullYear()}-${date.getMonth()}`, label: date.toLocaleDateString('en-PH', { month: 'long' }), value: 0 }
  })
  countedOrders.forEach((order) => { const date = new Date(order.placed_at); const month = months.find((item) => item.key === `${date.getFullYear()}-${date.getMonth()}`); if (month) month.value += Number(order.total_amount) })
  const maxMonth = Math.max(1, ...months.map((month) => month.value))
  const trendPoints = months.map((month, index) => `${index * 180},${160 - month.value / maxMonth * 130}`).join(' ')

  return <div className="admin-content"><AdminHeader title="Dashboard" subtitle="Philippine specialty coffee management"><Select value={range} onChange={(e) => setRange(e.target.value)}><option>All time</option><option>Last 3 months</option><option>This year</option></Select></AdminHeader><div className="kpi-grid">{[[CircleDollarSign, peso(sales), 'Total Coffee Sales', `${orders.length} orders counted`, 'green'], [Users, String(activeSubs), 'Active Subscriptions', `${pausedSubs} paused`, 'green'], [Package, String(low), 'Low-Stock Beans', `${low - out} low, ${out} out of stock`, low ? 'red' : 'green'], [ShoppingCart, String(pending), 'Pending Orders', pending ? 'Needs review' : 'All clear', 'amber'], [MapPin, hasSales ? best.product.origin.split(',')[0] : '—', 'Best-Selling Origin', hasSales ? peso(best.value) : 'No sales yet', 'green'], [Clock3, '0', 'Freshness Alerts', 'No batches tracked yet', 'amber']].map(([Icon, value, title, text, tone]) => <Card key={String(title)}><div className="kpi-icon"><Icon size={20} /></div><Badge tone={tone as 'green'}>{String(text).split(' ')[0]}</Badge><strong>{String(value)}</strong><span>{String(title)}</span><small>{String(text)}</small></Card>)}</div><div className="chart-grid"><Card className="bar-chart"><div className="chart-head"><div><h2>Sales by Coffee Product</h2><p>Revenue, {range.toLowerCase()}</p></div><BarChart3 size={19} /></div><div className="bars">{productTotals.map((item) => <div key={item.product.id}><span style={{ height: `${Math.max(12, item.value / maxProduct * 100)}%` }}><b>{peso(item.value)}</b></span><small>{item.product.name.split(' ')[0]}</small></div>)}</div></Card><Card className="donut-card"><div className="chart-head"><div><h2>Sales by Payment Method</h2><p>Revenue split, {range.toLowerCase()}</p></div></div><div className="donut-wrap"><div className="donut" style={sales > 0 ? { background: `conic-gradient(${donutStops})` } : undefined}><span><strong>{peso(sales)}</strong><small>Total sales</small></span></div><div className="legend">{methodTotals.length === 0 ? <div><i /><span>No orders yet</span><strong>{peso(0)}</strong></div> : methodTotals.map(([method, value], index) => <div key={method}><i style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} /><span>{method}</span><strong>{peso(value)}</strong></div>)}</div></div></Card></div><Card className="line-card"><div className="chart-head"><div><h2>Revenue Trend — Last 6 Months</h2><p>Total sales, last 6 months {peso(months.reduce((sum, month) => sum + month.value, 0))}</p></div></div><svg viewBox="0 0 900 180" role="img" aria-label="Revenue trend"><polyline points={trendPoints} /></svg><div className="months">{months.map((month) => <span key={month.key}>{month.label}</span>)}</div></Card></div>
}

type ProductForm = { name: string; origin: string; roast: string; stock: string; lowThreshold: string; supplierId: string; bestBefore: string; storage: string; p250: string; p500: string; p1000: string }
const emptyProductForm: ProductForm = { name: '', origin: '', roast: 'Medium', stock: '0', lowThreshold: '20', supplierId: '', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', p250: '', p500: '', p1000: '' }
const formFromProduct = (item: AdminProduct): ProductForm => ({ name: item.name, origin: item.origin, roast: item.roast, stock: String(item.stock), lowThreshold: String(item.lowThreshold), supplierId: item.supplierId ?? '', bestBefore: item.bestBefore, storage: item.storage, p250: String(item.prices['250g']), p500: String(item.prices['500g']), p1000: String(item.prices['1kg']) })

function AdminProducts({ id }: { id?: string }) {
  const { data: items, error, reload } = useLoad(fetchAdminProducts)
  const { data: suppliers } = useLoad(fetchSupplierOptions)
  const [query, setQuery] = useState('')
  useEffect(() => { const key = searchKey(id); if (key) setQuery(key) }, [id])
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyProductForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const setField = (key: keyof ProductForm) => (event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: event.target.value })
  const openForm = (target: AdminProduct | 'new') => { setEditing(target); setForm(target === 'new' ? emptyProductForm : formFromProduct(target)); setFormError('') }
  // Keeps the customer shop in step with what was just saved (hidden products are left out).
  const refreshStorefront = async () => {
    try {
      const list = (await fetchProducts()).filter((item) => item.active)
      if (list.length) products.splice(0, products.length, ...list)
    } catch { /* the shop reloads the catalog by itself next time */ }
  }
  const submit = async () => {
    if (!editing) return
    const name = form.name.trim()
    const prices = { '250g': Number(form.p250), '500g': Number(form.p500), '1kg': Number(form.p1000) }
    const stock = Number(form.stock)
    const lowThreshold = Number(form.lowThreshold)
    if (!name) { setFormError('Please enter a product name.'); return }
    if (![prices['250g'], prices['500g'], prices['1kg']].every((value) => Number.isFinite(value) && value > 0)) { setFormError('Please enter a price above 0 for all three sizes.'); return }
    if (!Number.isInteger(stock) || stock < 0 || !Number.isInteger(lowThreshold) || lowThreshold < 0) { setFormError('Stock and low-stock level must be whole numbers, 0 or more.'); return }
    setSaving(true); setFormError(''); setNotice(''); setActionError('')
    try {
      await saveProduct({ name, origin: form.origin.trim(), roast: form.roast, stock, lowThreshold, supplierId: form.supplierId || null, bestBefore: form.bestBefore.trim(), storage: form.storage.trim(), prices }, editing === 'new' ? undefined : editing.id, editing === 'new' ? {} : editing.variantIds)
      setNotice(editing === 'new' ? `${name} was added.` : `${name} was saved.`)
      setEditing(null)
      reload()
      void refreshStorefront()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not save the product.')
    } finally { setSaving(false) }
  }
  const toggle = async (item: AdminProduct) => {
    setBusyId(item.id); setNotice(''); setActionError('')
    try {
      await setProductActive(item.id, !item.active)
      setNotice(item.active ? `${item.name} is now hidden from the store.` : `${item.name} is showing in the store again.`)
      reload()
      void refreshStorefront()
    } catch (reason) {
      setActionError(`Could not update ${item.name}: ${reason instanceof Error ? reason.message : 'please try again.'}`)
    } finally { setBusyId(null) }
  }
  const list = (items ?? []).filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
  return <div className="admin-content"><AdminHeader title="Products" subtitle="Manage the Kape Alpas coffee catalog"><Button onClick={() => openForm('new')}><Plus size={16} /> Add Product</Button></AdminHeader>{error && <div className="auth-error"><X size={17} /> {error}</div>}{actionError && <div className="auth-error"><X size={17} /> {actionError}</div>}{notice && <p style={{ margin: '0 0 14px', padding: 12, borderRadius: 9, color: 'var(--green)', background: 'var(--green-bg)', fontSize: 12 }}>{notice}</p>}<Card className="table-card"><div className="table-tools"><div className="search-field"><Search size={17} /><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products..." /></div><Badge>{items ? `${items.length} coffee beans` : 'Loading…'}</Badge></div><div className="data-table"><div className="table-row table-head"><span>Product</span><span>Origin / Roast</span><span>Price</span><span>Stock</span><span>Status</span><span>Actions</span></div>{items === null && !error && <p style={{ padding: 18 }}>Loading products…</p>}{list.map((item) => <div className="table-row" key={item.id}><span className="table-product"><ProductImage product={{ imagePosition: item.imagePosition } as Product} /><strong>{item.name}</strong></span><span>{item.origin}<small>{item.roast} Roast</small></span><span>{peso(item.prices['250g'])}<small>250g</small></span><span>{item.stock}</span><span><Badge tone={!item.active ? 'gray' : item.stock === 0 ? 'red' : item.stock <= item.lowThreshold ? 'amber' : 'green'}>{!item.active ? 'Hidden' : item.stock === 0 ? 'Out of stock' : item.stock <= item.lowThreshold ? 'Low stock' : 'Active'}</Badge></span><span className="table-actions"><Button variant="ghost" onClick={() => openForm(item)}>Edit</Button><Button variant="ghost" disabled={busyId === item.id} onClick={() => toggle(item)}>{item.active ? 'Hide from store' : 'Show in store'}</Button></span></div>)}</div></Card>{editing && <div className="modal-shell"><Card className="product-modal"><div className="modal-head"><div><span>PRODUCT FORM</span><h2>{editing === 'new' ? 'Add Product' : editing.name}</h2></div><button onClick={() => setEditing(null)}><X /></button></div>{formError && <div className="auth-error"><X size={17} /> {formError}</div>}<div className="form-grid"><Field label="Name" value={form.name} onChange={setField('name')} /><Field label="Origin" value={form.origin} onChange={setField('origin')} /><label className="form-field"><span>Roast Level</span><Select value={form.roast} onChange={(e) => setForm({ ...form, roast: e.target.value })}><option>Light</option><option>Medium</option><option>Medium-Dark</option><option>Dark</option></Select></label><label className="form-field"><span>Supplier</span><Select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}><option value="">No supplier</option>{(suppliers ?? []).map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}{supplier.active ? '' : ' (inactive)'}</option>)}</Select></label><Field label="Stock (units on hand)" value={form.stock} onChange={setField('stock')} /><Field label="Low-stock level" value={form.lowThreshold} onChange={setField('lowThreshold')} /><Field label="250g Price (₱)" value={form.p250} onChange={setField('p250')} /><Field label="500g Price (₱)" value={form.p500} onChange={setField('p500')} /><Field label="1kg Price (₱)" value={form.p1000} onChange={setField('p1000')} /><Field label="Best-before note" value={form.bestBefore} onChange={setField('bestBefore')} /><Field label="Storage instructions" wide value={form.storage} onChange={setField('storage')} /></div>{editing === 'new' && <p style={{ margin: '12px 0 0', fontSize: 11 }}>Photo upload is not available yet. A new product shows a placeholder crop of the shared coffee picture for now.</p>}<div className="modal-actions"><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button disabled={saving} onClick={submit}>{saving ? 'Saving…' : 'Save Product'}</Button></div></Card></div>}</div>
}

type SupplierForm = { name: string; contactName: string; email: string; phone: string; address: string; notes: string }
const emptySupplierForm: SupplierForm = { name: '', contactName: '', email: '', phone: '', address: '', notes: '' }

function AdminSuppliers() {
  const { data: items, error, reload } = useLoad(fetchAdminSuppliers)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<AdminSupplier | 'new' | null>(null)
  const [form, setForm] = useState<SupplierForm>(emptySupplierForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const setField = (key: keyof SupplierForm) => (event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: event.target.value })
  const openForm = (target: AdminSupplier | 'new') => {
    setEditing(target)
    setForm(target === 'new' ? emptySupplierForm : { name: target.name, contactName: target.contactName, email: target.email, phone: target.phone, address: target.address, notes: target.notes })
    setFormError('')
  }
  const submit = async () => {
    if (!editing) return
    const name = form.name.trim()
    const email = form.email.trim()
    if (!name) { setFormError('Please enter the supplier name.'); return }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setFormError('That email address does not look right.'); return }
    setSaving(true); setFormError(''); setNotice(''); setActionError('')
    try {
      await saveSupplier({ name, contactName: form.contactName.trim(), email, phone: form.phone.trim(), address: form.address.trim(), notes: form.notes.trim() }, editing === 'new' ? undefined : editing.id)
      setNotice(editing === 'new' ? `${name} was added.` : `${name} was saved.`)
      setEditing(null)
      reload()
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not save the supplier.')
    } finally { setSaving(false) }
  }
  const toggle = async (item: AdminSupplier) => {
    setBusyId(item.id); setNotice(''); setActionError('')
    try {
      await setSupplierActive(item.id, !item.active)
      setNotice(item.active ? `${item.name} is now inactive.` : `${item.name} is active again.`)
      reload()
    } catch (reason) {
      setActionError(`Could not update ${item.name}: ${reason instanceof Error ? reason.message : 'please try again.'}`)
    } finally { setBusyId(null) }
  }
  const list = (items ?? []).filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
  return <div className="admin-content"><AdminHeader title="Suppliers" subtitle="Farms, cooperatives, and delivered batches"><Button onClick={() => openForm('new')}><Plus size={16} /> Add Supplier</Button></AdminHeader>{error && <div className="auth-error"><X size={17} /> {error}</div>}{actionError && <div className="auth-error"><X size={17} /> {actionError}</div>}{notice && <p style={{ margin: '0 0 14px', padding: 12, borderRadius: 9, color: 'var(--green)', background: 'var(--green-bg)', fontSize: 12 }}>{notice}</p>}<Card className="table-card"><div className="table-tools"><div className="search-field"><Search size={17} /><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search suppliers..." /></div><Badge>{items ? `${items.length} suppliers` : 'Loading…'}</Badge></div><div className="data-table"><div className="table-row table-head"><span>Supplier</span><span>Contact</span><span>Location</span><span>Products</span><span>Status</span><span>Actions</span></div>{items === null && !error && <p style={{ padding: 18 }}>Loading suppliers…</p>}{items !== null && list.length === 0 && <p style={{ padding: 18 }}>No suppliers found.</p>}{list.map((item) => <div className="table-row" key={item.id}><span><strong>{item.name}</strong></span><span>{item.contactName || item.email || '—'}<small>{item.contactName ? item.email || item.phone : item.phone}</small></span><span>{item.address || '—'}</span><span>{item.productCount}</span><span><Badge tone={item.active ? 'green' : 'gray'}>{item.active ? 'Active' : 'Inactive'}</Badge></span><span className="table-actions"><Button variant="ghost" onClick={() => openForm(item)}>Edit</Button><Button variant="ghost" disabled={busyId === item.id} onClick={() => toggle(item)}>{item.active ? 'Deactivate' : 'Activate'}</Button></span></div>)}</div></Card>{editing && <div className="modal-shell"><Card className="product-modal"><div className="modal-head"><div><span>SUPPLIER FORM</span><h2>{editing === 'new' ? 'Add Supplier' : editing.name}</h2></div><button onClick={() => setEditing(null)}><X /></button></div>{formError && <div className="auth-error"><X size={17} /> {formError}</div>}<div className="form-grid"><Field label="Supplier name" value={form.name} onChange={setField('name')} /><Field label="Contact person" value={form.contactName} onChange={setField('contactName')} /><Field label="Email" value={form.email} onChange={setField('email')} /><Field label="Phone" value={form.phone} onChange={setField('phone')} /><Field label="Location / address" wide value={form.address} onChange={setField('address')} /><Field label="Notes" wide value={form.notes} onChange={setField('notes')} /></div><div className="modal-actions"><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button disabled={saving} onClick={submit}>{saving ? 'Saving…' : 'Save Supplier'}</Button></div></Card></div>}</div>
}

const STOCK_REASONS = ['Received new stock', 'Damaged or spoiled', 'Stock count correction', 'Other']

function InventoryPage() {
  const { data: items, error, reload } = useLoad(fetchAdminProducts)
  const { data: history, error: historyError, reload: reloadHistory } = useLoad(fetchStockAdjustments)
  const [target, setTarget] = useState<AdminProduct | null>(null)
  const [change, setChange] = useState('')
  const [reason, setReason] = useState(STOCK_REASONS[0])
  const [details, setDetails] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  // Stepper: tap + or - to change by 1; hold to keep going (faster after a moment).
  const delayRef = useRef<number | undefined>(undefined)
  const repeatRef = useRef<number | undefined>(undefined)
  const stopHold = () => { window.clearTimeout(delayRef.current); window.clearInterval(repeatRef.current) }
  useEffect(() => stopHold, [])
  const bump = (step: number) => setChange((previous) => {
    const next = (Number(previous) || 0) + step
    return String(Math.max(-(target?.stock ?? 0), Math.min(100000, next)))
  })
  const startHold = (direction: 1 | -1) => {
    stopHold()
    bump(direction)
    let ticks = 0
    delayRef.current = window.setTimeout(() => {
      repeatRef.current = window.setInterval(() => { ticks += 1; bump(direction * (ticks > 12 ? 5 : 1)) }, 90)
    }, 400)
  }
  const holdProps = (direction: 1 | -1) => ({
    onPointerDown: () => startHold(direction),
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
    onClick: (event: { detail: number }) => { if (event.detail === 0) bump(direction) },
    style: { touchAction: 'manipulation', userSelect: 'none', width: 52, fontSize: 22, padding: 0 } as const,
  })
  const openAdjust = (item: AdminProduct) => { setTarget(item); setChange(''); setReason(STOCK_REASONS[0]); setDetails(''); setFormError('') }
  const amount = Number(change)
  const validAmount = change.trim() !== '' && Number.isInteger(amount) && amount !== 0
  const submit = async () => {
    if (!target) return
    if (!validAmount) { setFormError('Enter a whole number that is not 0, like 10 or -3.'); return }
    if (target.stock + amount < 0) { setFormError(`Stock cannot go below 0. There are only ${target.stock} on hand.`); return }
    if (reason === 'Other' && !details.trim()) { setFormError('Please describe the reason.'); return }
    const fullReason = details.trim() && reason !== 'Other' ? `${reason}: ${details.trim()}` : reason === 'Other' ? details.trim() : reason
    setSaving(true); setFormError(''); setNotice('')
    try {
      const result = await adjustStock(target.id, amount, fullReason)
      setNotice(`${target.name}: stock changed from ${result.before} to ${result.after}.`)
      setTarget(null)
      reload(); reloadHistory()
      try { const list = (await fetchProducts()).filter((item) => item.active); if (list.length) products.splice(0, products.length, ...list) } catch { /* the shop reloads by itself next time */ }
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Could not change the stock.')
    } finally { setSaving(false) }
  }
  const active = (items ?? []).filter((item) => item.active)
  const attention = active.filter((item) => item.stock <= item.lowThreshold)
  return <div className="admin-content"><AdminHeader title="Inventory" subtitle="Stock on hand and every change made to it" />{error && <div className="auth-error"><X size={17} /> {error}</div>}{notice && <p style={{ margin: '0 0 14px', padding: 12, borderRadius: 9, color: 'var(--green)', background: 'var(--green-bg)', fontSize: 12 }}>{notice}</p>}{items && <div className="inventory-alert"><Clock3 /><div><strong>{attention.length === 0 ? 'Stock levels look good' : `${attention.length} ${attention.length === 1 ? 'bean needs' : 'beans need'} attention`}</strong><span>{attention.length === 0 ? 'No bean is at or below its low-stock level.' : attention.map((item) => `${item.name} (${item.stock})`).join(', ')}</span></div></div>}<Card className="table-card"><div className="data-table"><div className="table-row table-head"><span>Product</span><span>On hand</span><span>Low-stock level</span><span>Status</span><span>Action</span></div>{items === null && !error && <p style={{ padding: 18 }}>Loading stock…</p>}{(items ?? []).map((item) => <div className="table-row" key={item.id}><span className="table-product"><ProductImage product={{ imagePosition: item.imagePosition } as Product} /><strong>{item.name}</strong></span><span>{item.stock} units</span><span>{item.lowThreshold}</span><span><Badge tone={!item.active ? 'gray' : item.stock === 0 ? 'red' : item.stock <= item.lowThreshold ? 'amber' : 'green'}>{!item.active ? 'Hidden' : item.stock === 0 ? 'Out of stock' : item.stock <= item.lowThreshold ? 'Low stock' : 'Good'}</Badge></span><span><Button variant="outline" onClick={() => openAdjust(item)}>Adjust stock</Button></span></div>)}</div></Card><Card className="stock-log"><h2>Recent Stock Adjustments</h2>{historyError && <p>Could not load the history: {historyError}</p>}{history === null && !historyError && <p>Loading history…</p>}{history && history.length === 0 && <p>No adjustments yet. Changes you make here will appear in this list.</p>}{(history ?? []).map((entry) => <div key={entry.id}><span>{orderDateTime(entry.at)} · {entry.productName} · {entry.change > 0 ? '+' : '−'}{Math.abs(entry.change)} ({entry.before} → {entry.after}) · {entry.reason}</span><span>{entry.by}</span></div>)}</Card>{target && <div className="modal-shell"><Card className="small-modal"><div className="modal-head"><h2>Adjust Stock</h2><button onClick={() => setTarget(null)}><X /></button></div><p style={{ margin: '0 0 12px', fontSize: 12 }}><strong>{target.name}</strong> · {target.stock} on hand</p>{formError && <div className="auth-error"><X size={17} /> {formError}</div>}<div className="form-field"><span>Change (tap + or −, or hold to go faster)</span><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Button type="button" variant="outline" aria-label="Remove 1" {...holdProps(-1)}>−</Button><Input inputMode="numeric" value={change} placeholder="0" onChange={(e) => setChange(e.target.value.replace(/[^0-9+-]/g, ''))} style={{ textAlign: 'center', fontSize: 20, fontWeight: 700 }} /><Button type="button" variant="outline" aria-label="Add 1" {...holdProps(1)}>+</Button></div><div style={{ display: 'flex', gap: 8, marginTop: 8 }}>{[-10, 10, 50].map((step) => <Button key={step} type="button" variant="ghost" style={{ flex: 1, minHeight: 34, padding: '4px 8px', border: '1px solid #e3d6c9' }} onClick={() => bump(step)}>{step > 0 ? `+${step}` : `−${Math.abs(step)}`}</Button>)}</div></div>{validAmount && <p style={{ margin: '4px 0 10px', fontSize: 12 }}>Stock will become <strong>{target.stock + amount}</strong>.</p>}<label className="form-field"><span>Reason</span><Select value={reason} onChange={(e) => setReason(e.target.value)}>{STOCK_REASONS.map((item) => <option key={item}>{item}</option>)}</Select></label><Field label={reason === 'Other' ? 'Describe the reason' : 'Extra details (optional)'} value={details} onChange={(e) => setDetails(e.target.value)} /><Button disabled={saving} onClick={submit}>{saving ? 'Saving…' : 'Save Adjustment'}</Button></Card></div>}</div>
}

function AdminOrders({ id }: { id?: string }) {
  const { data: orders, error, reload } = useLoad(fetchAdminOrders)
  const [status, setStatus] = useState('All')
  const [payment, setPayment] = useState('All')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  useEffect(() => { const key = searchKey(id); if (key) setSelectedId(key) }, [id])
  const [nextStatus, setNextStatus] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveNote, setSaveNote] = useState('')
  const list = orders ?? []
  const selected = list.find((order) => order.id === selectedId) ?? null
  const paymentMethods = [...new Set(list.map((order) => order.payments[0]?.payment_method).filter(Boolean))] as string[]
  const visible = list.filter((order) => (status === 'All' || statusInfo(order.status).label === status) && (payment === 'All' || order.payments[0]?.payment_method === payment))
  const statusLabels = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled', 'Refunded']
  const allowedNext = selected ? NEXT_STATUSES[selected.status] ?? [] : []
  const openOrder = (order: AdminOrder) => { setSelectedId(order.id); setNextStatus(''); setConfirming(false); setSaveError(''); setSaveNote('') }
  const closeOrder = () => { setSelectedId(null); setNextStatus(''); setConfirming(false); setSaveError(''); setSaveNote('') }
  const needsConfirm = nextStatus === 'cancelled' || nextStatus === 'refunded'
  const save = async () => {
    if (!selected || !nextStatus) return
    setSaving(true); setSaveError(''); setSaveNote('')
    try {
      await updateOrderStatus(selected.id, nextStatus)
      setSaveNote(`Status changed to ${statusInfo(nextStatus).label}.${nextStatus === 'cancelled' ? ' Stock was put back.' : ''}`)
      setNextStatus(''); setConfirming(false)
      reload()
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'Could not update the order.')
      setConfirming(false)
    } finally { setSaving(false) }
  }
  const onApply = () => { if (needsConfirm && !confirming) { setConfirming(true); return } void save() }
  return <div className="admin-content"><AdminHeader title="Orders" subtitle="Live orders placed through the Kape Alpas store" /><Card className="table-card"><div className="table-tools"><Select value={status} onChange={(e) => setStatus(e.target.value)}><option>All</option>{statusLabels.map((v) => <option key={v}>{v}</option>)}</Select><Select value={payment} onChange={(e) => setPayment(e.target.value)}><option>All</option>{paymentMethods.map((v) => <option key={v}>{v}</option>)}</Select></div><div className="data-table"><div className="table-row orders table-head"><span>Order</span><span>Date</span><span>Customer</span><span>Payment</span><span>Status</span><span>Total</span></div>{orders === null ? <div className="table-row orders"><span>{error || 'Loading orders…'}</span></div> : visible.length === 0 ? <div className="table-row orders"><span>No orders found.</span></div> : visible.map((order) => <button className="table-row orders" key={order.id} onClick={() => openOrder(order)}><span><strong>{order.order_number}</strong></span><span>{orderDate(order.placed_at)}</span><span>{order.customers?.full_name || '—'}</span><span>{order.payments[0]?.payment_method || '—'}</span><span><Badge tone={statusInfo(order.status).tone}>{statusInfo(order.status).label}</Badge></span><span><strong>{peso(Number(order.total_amount))}</strong></span></button>)}</div></Card>{selected && <div className="modal-shell"><Card className="product-modal"><div className="modal-head"><div><span>ORDER DETAIL</span><h2>{selected.order_number}</h2></div><button onClick={closeOrder}><X /></button></div><div className="detail-summary"><div><small>Customer</small><strong>{selected.customers?.full_name || '—'}</strong></div><div><small>Payment</small><strong>{selected.payments[0]?.payment_method || '—'} · {selected.payments[0]?.status || '—'}</strong></div><div><small>Total</small><strong>{peso(Number(selected.total_amount))}</strong></div></div><h3>Items</h3>{selected.order_items.map((item, index) => <div className="order-detail-line" key={index}><span>{item.product_name} {item.variant_label} × {item.quantity}</span><strong>{peso(Number(item.line_total))}</strong></div>)}<div className="detail-summary"><div><small>Current status</small><strong><Badge tone={statusInfo(selected.status).tone}>{statusInfo(selected.status).label}</Badge></strong></div></div>{allowedNext.length === 0 ? <p className="sync-note"><CheckCircle2 size={16} /> This order is {statusInfo(selected.status).label.toLowerCase()}, so its status can no longer be changed.</p> : <label className="form-field"><span>Change status to</span><Select value={nextStatus} onChange={(e) => { setNextStatus(e.target.value); setConfirming(false); setSaveError(''); setSaveNote('') }} disabled={saving}><option value="">Choose the next step…</option>{allowedNext.map((value) => <option key={value} value={value}>{statusInfo(value).label}</option>)}</Select></label>}{confirming && <p className="checkout-error">{nextStatus === 'cancelled' ? 'Cancel this order? The ordered coffee will be added back to stock. This cannot be undone.' : 'Refund this order? This cannot be undone. Stock is not changed.'}</p>}{saveError && <p className="checkout-error">{saveError}</p>}{saveNote && <p className="sync-note"><CheckCircle2 size={16} /> {saveNote}</p>}{allowedNext.length > 0 && <Button onClick={onApply} disabled={!nextStatus || saving}>{saving ? 'Saving…' : confirming ? (nextStatus === 'cancelled' ? 'Yes, cancel order' : 'Yes, refund order') : 'Update status'}</Button>}<Button variant="outline" onClick={closeOrder} disabled={saving}>Close</Button></Card></div>}</div>
}

function AdminSubscriptions() {
  const { data: subs, error, reload } = useLoad(fetchAdminSubscriptions)
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')
  const [note, setNote] = useState('')
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
  const isDue = (sub: AdminSubscription) => sub.status === 'active' && Boolean(sub.next_delivery_date) && String(sub.next_delivery_date) <= today
  const list = [...(subs ?? [])].sort((a, b) => Number(isDue(b)) - Number(isDue(a)) || Number(a.status === 'cancelled') - Number(b.status === 'cancelled'))
  const dueCount = list.filter(isDue).length
  const create = async (sub: AdminSubscription) => {
    setBusy(sub.id); setActionError(''); setNote('')
    try {
      const result = await createSubscriptionOrder(sub.id)
      setNote(`Order ${result.order_number} created (${peso(Number(result.total_amount))}, 15% off). Next delivery: ${new Date(`${result.next_delivery_date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}.`)
      reload()
    } catch (reason) { setActionError(reason instanceof Error ? reason.message : 'Could not create the order.') }
    finally { setBusy('') }
  }
  return <div className="admin-content"><AdminHeader title="Subscriptions" subtitle="Create the order for each delivery that is due" />{error && <div className="auth-error"><X size={17} /> {error}</div>}{actionError && <div className="auth-error"><X size={17} /> {actionError}</div>}{note && <small style={{ display: 'block', margin: '0 0 12px', color: 'var(--muted)', fontSize: 11 }}>{note}</small>}<Card className="table-card"><div className="table-tools"><strong style={{ fontSize: 11 }}>{subs === null ? 'Loading…' : dueCount === 0 ? 'No deliveries due today' : `${dueCount} ${dueCount === 1 ? 'delivery is' : 'deliveries are'} due`}</strong></div><div className="data-table"><div className="table-row orders table-head"><span>Customer</span><span>Coffee</span><span>Every</span><span>Next delivery</span><span>Status</span><span>Action</span></div>{subs === null ? <div className="table-row orders"><span>{error || 'Loading subscriptions…'}</span></div> : list.length === 0 ? <div className="table-row orders"><span>No subscriptions yet.</span></div> : list.map((sub) => <div className="table-row orders" key={sub.id}><span><strong>{sub.customers?.full_name || '—'}</strong><small>{sub.customers?.email || ''}</small></span><span>{sub.product_variants?.products?.name ?? 'Coffee'} {sub.product_variants?.size_grams}g × {sub.quantity}</span><span>{frequencyLabel(sub.frequency)}</span><span>{sub.next_delivery_date && sub.status !== 'cancelled' ? new Date(`${sub.next_delivery_date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}</span><span><Badge tone={sub.status === 'active' ? (isDue(sub) ? 'amber' : 'green') : sub.status === 'paused' ? 'amber' : 'gray'}>{isDue(sub) ? 'Due' : sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}</Badge></span><span>{isDue(sub) ? <Button disabled={busy === sub.id} onClick={() => void create(sub)}>{busy === sub.id ? 'Creating…' : 'Create order'}</Button> : sub.status === 'active' ? 'Not due yet' : '—'}</span></div>)}</div></Card></div>
}

function AdminReviews() {
  const { data: reviews, error, reload } = useLoad(fetchAdminReviews)
  const [busy, setBusy] = useState('')
  const [actionError, setActionError] = useState('')
  const toggle = async (review: AdminReview) => {
    setBusy(review.id); setActionError('')
    try { await setReviewPublished(review.id, !review.is_published); reload() } catch (reason) { setActionError(reason instanceof Error ? reason.message : 'Could not update review visibility.') } finally { setBusy('') }
  }
  return <div className="admin-content"><AdminHeader title="Reviews" subtitle="Customer feedback and moderation" />{actionError && <div className="auth-error"><X size={17} /> {actionError}</div>}<Card className="table-card"><div className="table-tools"><strong style={{ fontSize: 11 }}>{reviews === null ? 'Loading…' : `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`}</strong><span style={{ color: 'var(--muted)', fontSize: 10 }}>Reviews appear automatically after submission. Hide only reviews that violate the rules.</span></div><div className="data-table"><div className="table-row reviews table-head"><span>Customer</span><span>Coffee</span><span>Review</span><span>Status</span><span>Action</span></div>{reviews === null ? <div className="table-row reviews"><span>{error || 'Loading reviews…'}</span></div> : reviews.length === 0 ? <div className="table-row reviews"><span>No customer reviews yet.</span></div> : reviews.map((review) => <div className="table-row reviews" key={review.id}><span><strong>{review.customers?.full_name || 'Customer'}</strong><small>{review.customers?.email || ''}</small></span><span>{review.products?.name || 'Coffee'}</span><span><strong>{'★'.repeat(Math.max(1, Math.min(5, review.rating)))}</strong><small>{review.title || review.body || 'No comment'}</small></span><span><Badge tone={review.is_published ? 'green' : 'amber'}>{review.is_published ? 'Visible' : 'Hidden'}</Badge></span><span><Button variant={review.is_published ? 'outline' : 'accent'} disabled={busy === review.id} onClick={() => void toggle(review)}>{busy === review.id ? 'Saving…' : review.is_published ? 'Hide' : 'Show'}</Button></span></div>)}</div></Card></div>
}

function AdminCustomers() {
  const { data, error } = useLoad(fetchAdminCustomers)
  const rows = (data ?? []).map((customer) => {
    const counted = customer.orders.filter((order) => order.status !== 'cancelled' && order.status !== 'refunded')
    const subscription = customer.subscriptions.some((item) => item.status === 'active') ? 'Active' : customer.subscriptions.some((item) => item.status === 'paused') ? 'Paused' : 'None'
    return [customer.full_name || '—', customer.email || '—', String(counted.length), peso(counted.reduce((sum, order) => sum + Number(order.total_amount), 0)), subscription]
  })
  return <SimpleAdmin title="Customers" subtitle="Customer value and subscription history" columns={['Customer', 'Email', 'Orders', 'Total Spent', 'Subscription']} rows={rows} emptyText={data === null ? (error || 'Loading customers…') : 'No customers yet.'} />
}

function SimpleAdmin({ title, subtitle, columns, rows, action, emptyText }: { title: string; subtitle: string; columns: string[]; rows: string[][]; action?: string; emptyText?: string }) {
  return <div className="admin-content"><AdminHeader title={title} subtitle={subtitle}>{action && <Button><Plus size={16} /> {action}</Button>}</AdminHeader><Card className="table-card"><div className="data-table"><div className="table-row simple table-head">{columns.map((c) => <span key={c}>{c}</span>)}</div>{rows.length === 0 && emptyText && <div className="table-row simple"><span>{emptyText}</span></div>}{rows.map((row, index) => <button className="table-row simple" key={index}>{row.map((cell, i) => <span key={i}>{i === 0 ? <strong>{cell}</strong> : cell}</span>)}</button>)}</div></Card></div>
}

function ReportsPage() {
  const reportNames = ['Sales by Product', 'Sales by Origin', 'Sales by Payment Method', 'Sales by Month']
  const [report, setReport] = useState(reportNames[0])
  const [range, setRange] = useState('All time')
  const { data: allOrders, error } = useLoad(fetchAdminOrders)
  if (allOrders === null) return <div className="admin-content"><AdminHeader title="Reports" subtitle="Sales reports from your real orders" /><Card><p>{error || 'Loading reports…'}</p></Card></div>

  // Only real orders that still count (cancelled and refunded orders are left out), inside the chosen time range.
  const now = new Date()
  const since = range === 'Last 3 months' ? new Date(now.getFullYear(), now.getMonth() - 2, 1) : range === 'This year' ? new Date(now.getFullYear(), 0, 1) : null
  const orders = allOrders.filter(COUNTED_ORDER).filter((order) => !since || new Date(order.placed_at) >= since)
  const totalSales = orders.reduce((sum, order) => sum + Number(order.total_amount), 0)
  const items = orders.flatMap((order) => order.order_items)
  const unitsSold = items.reduce((sum, item) => sum + Number(item.quantity), 0)
  const averageOrder = orders.length ? totalSales / orders.length : 0

  // Each row: name, money, and a short detail line.
  type Row = { name: string; value: number; detail: string }
  let rows: Row[] = []
  if (report === 'Sales by Product') {
    const map: Record<string, { value: number; units: number }> = {}
    items.forEach((item) => { const entry = map[item.product_name] ?? (map[item.product_name] = { value: 0, units: 0 }); entry.value += Number(item.line_total); entry.units += Number(item.quantity) })
    rows = Object.entries(map).map(([name, entry]) => ({ name, value: entry.value, detail: `${entry.units} sold` }))
  } else if (report === 'Sales by Origin') {
    const map: Record<string, { value: number; units: number }> = {}
    items.forEach((item) => {
      const origin = (products.find((product) => product.name === item.product_name)?.origin ?? 'Other').split(',')[0]
      const entry = map[origin] ?? (map[origin] = { value: 0, units: 0 }); entry.value += Number(item.line_total); entry.units += Number(item.quantity)
    })
    rows = Object.entries(map).map(([name, entry]) => ({ name, value: entry.value, detail: `${entry.units} sold` }))
  } else if (report === 'Sales by Payment Method') {
    const map: Record<string, { value: number; count: number }> = {}
    orders.forEach((order) => { const method = order.payments[0]?.payment_method || 'Unknown'; const entry = map[method] ?? (map[method] = { value: 0, count: 0 }); entry.value += Number(order.total_amount); entry.count += 1 })
    rows = Object.entries(map).map(([name, entry]) => ({ name, value: entry.value, detail: `${entry.count} ${entry.count === 1 ? 'order' : 'orders'}` }))
  } else {
    const map: Record<string, { label: string; value: number; count: number }> = {}
    orders.forEach((order) => {
      const date = new Date(order.placed_at); const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const entry = map[key] ?? (map[key] = { label: date.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }), value: 0, count: 0 }); entry.value += Number(order.total_amount); entry.count += 1
    })
    rows = Object.keys(map).sort().map((key) => ({ name: map[key].label, value: map[key].value, detail: `${map[key].count} ${map[key].count === 1 ? 'order' : 'orders'}` }))
  }
  if (report !== 'Sales by Month') rows.sort((a, b) => b.value - a.value)
  const maxValue = Math.max(1, ...rows.map((row) => row.value))

  const downloadCsv = () => {
    const quote = (text: string) => `"${text.replace(/"/g, '""')}"`
    const lines = [['Name', 'Sales (PHP)', 'Details'].map(quote).join(','), ...rows.map((row) => [quote(row.name), row.value.toFixed(2), quote(row.detail)].join(','))]
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `kape-alpas-${report.toLowerCase().replace(/[^a-z]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link); link.click(); link.remove()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return <div className="admin-content"><AdminHeader title="Reports" subtitle="Sales reports from your real orders"><Select value={range} onChange={(e) => setRange(e.target.value)}><option>All time</option><option>Last 3 months</option><option>This year</option></Select><Button variant="outline" onClick={downloadCsv} disabled={rows.length === 0}><Download size={16} /> CSV</Button></AdminHeader><div className="report-tabs">{reportNames.map((name) => <button className={report === name ? 'active' : ''} onClick={() => setReport(name)} key={name}>{name}</button>)}</div><div className="report-grid"><Card className="report-chart"><div className="chart-head"><div><h2>{report}</h2><p>Cancelled and refunded orders are not counted</p></div><Badge tone="green">Live data</Badge></div>{rows.length === 0 ? <p style={{ marginTop: 20 }}>No sales in this time range yet.</p> : <div className="horizontal-bars">{rows.map((row) => <div key={row.name}><span>{row.name}</span><i><b style={{ width: `${row.value / maxValue * 100}%` }} /></i><strong>{peso(row.value)}</strong></div>)}</div>}{rows.length > 0 && <div style={{ marginTop: 18, fontSize: 11 }}>{rows.map((row) => <div key={row.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderTop: '1px solid var(--cream-2)' }}><span>{row.name}</span><span>{row.detail}</span></div>)}</div>}</Card><Card className="etl-card"><h2 style={{ marginBottom: 12 }}>Summary</h2>{[['Total sales', peso(totalSales)], ['Orders counted', String(orders.length)], ['Coffee bags sold', String(unitsSold)], ['Average order', peso(averageOrder)]].map(([label, value]) => <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderTop: '1px solid var(--cream-2)', fontSize: 12 }}><span>{label}</span><strong>{value}</strong></div>)}<p style={{ marginTop: 12, fontSize: 10 }}>{range}</p></Card></div></div>
}

const roleLabel = (role: string) => role.charAt(0).toUpperCase() + role.slice(1)
const memberDate = (value: string) => new Date(value).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })

function TeamTable({ members }: { members: TeamMember[] }) {
  return <Card className="table-card"><div className="data-table"><div className="table-row users table-head"><span>User</span><span>Role</span><span>Status</span><span>Member since</span><span>Access</span></div>{members.map((member) => <div className="table-row users" key={member.id}><span className="user-cell"><span className="avatar">{member.name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'T'}</span><span><strong>{member.name}{member.isYou ? ' (you)' : ''}</strong><small>{member.email ?? 'Email is private'}</small></span></span><span>{roleLabel(member.role)}</span><span><Badge tone="green">Active</Badge></span><span>{memberDate(member.since)}</span><span><Badge tone="gray">Admin Portal</Badge></span></div>)}</div></Card>
}

function AdminUsers() {
  const { data: members, error } = useLoad(fetchTeamMembers)
  return <div className="admin-content"><AdminHeader title="User Management" subtitle="People who can use the Admin Portal" /><div className="admin-access-banner"><ShieldCheck /><div><strong>Access is controlled by the database</strong><span>For safety, new administrators are not added from this screen. Ask the shop owner to grant access.</span></div></div>{error && <div className="auth-error"><X size={17} /> {error}</div>}{members === null && !error && <Card><p>Loading team…</p></Card>}{members && <TeamTable members={members} />}<Card className="permissions-card"><h2>Roles</h2><div><span><strong>Owner</strong><small>The shop owner</small></span><Badge>Full Access</Badge></div><div><span><strong>Admin</strong><small>Manages products, orders, customers, suppliers, inventory and reports</small></span><Badge>Full Access</Badge></div><div><span><strong>Manager</strong><small>Currently has the same access as Admin</small></span><Badge tone="gray">Same as Admin</Badge></div></Card></div>
}

function SettingsPage() {
  const [section, setSection] = useState('Organization Profile')
  const { data: members, error: teamError } = useLoad(fetchTeamMembers)
  const { data: organization, error: orgError, reload: reloadOrganization } = useLoad(fetchOrganization)
  const [draft, setDraft] = useState({ name: '', legalName: '', email: '', phone: '' })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => { if (organization) setDraft({ name: organization.name, legalName: organization.legalName || '', email: organization.email || '', phone: organization.phone || '' }) }, [organization])
  const saveOrganization = async (event: FormEvent) => {
    event.preventDefault(); setSaved(false); setSaveError('')
    if (!draft.name.trim()) { setSaveError('Organization name is required.'); return }
    setSaving(true)
    try { await updateOrganization(draft); await reloadOrganization(); setSaved(true) } catch (reason) { setSaveError(reason instanceof Error ? reason.message : 'Could not save organization details.') } finally { setSaving(false) }
  }
  const row = (label: string, value: string, note?: string) => <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '11px 0', borderTop: '1px solid var(--cream-2)', fontSize: 12 }}><span>{label}{note && <small style={{ display: 'block', marginTop: 2, color: 'var(--muted)', fontSize: 10 }}>{note}</small>}</span><strong style={{ textAlign: 'right' }}>{value}</strong></div>
  return <div className="admin-content"><AdminHeader title="Settings" subtitle="Organization details and access controls" /><div className="settings-layout"><Card className="settings-nav">{['Organization Profile', 'Users & Roles', 'Delivery Fees', 'Payment Methods'].map((item) => <button className={section === item ? 'active' : ''} onClick={() => setSection(item)} key={item}>{item}</button>)}</Card><Card className="settings-panel"><h2>{section}</h2>
    {section === 'Organization Profile' && <div>{orgError && <div className="auth-error"><X size={17} /> {orgError}</div>}{saveError && <div className="auth-error"><X size={17} /> {saveError}</div>}{saved && <div className="settings-success">Organization details saved.</div>}{organization === null && !orgError && <p>Loading…</p>}{organization && <form onSubmit={saveOrganization}><label className="form-field"><span>Organization name</span><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label><label className="form-field"><span>Legal name</span><Input value={draft.legalName} onChange={(event) => setDraft({ ...draft, legalName: event.target.value })} placeholder="Optional" /></label><label className="form-field"><span>Support email</span><Input type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} placeholder="support@kapealpas.ph" /></label><label className="form-field"><span>Business phone</span><Input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="Optional" /></label><Button disabled={saving}>{saving ? 'Saving…' : 'Save organization details'}</Button></form>}</div>}
    {section === 'Users & Roles' && <div>{teamError && <div className="auth-error"><X size={17} /> {teamError}</div>}{members === null && !teamError && <p>Loading…</p>}{members && <><div className="role-list">{members.map((member) => <div key={member.id}><span className="avatar">{member.name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'T'}</span><div><strong>{member.name}{member.isYou ? ' (you)' : ''}</strong><small>{member.email ?? 'Email is private'}</small></div><Badge>{roleLabel(member.role)}</Badge></div>)}</div><p style={{ marginTop: 14, fontSize: 11 }}>Admin access is provisioned securely through the database. New administrators are not added from this screen.</p></>}</div>}
    {section === 'Delivery Fees' && <div>{row('Standard delivery', '₱150')}{row('Free delivery from', '₱1,500', 'Orders at or above this amount ship free.')}{row('Express delivery', 'Coming soon')}<p style={{ marginTop: 14, fontSize: 11 }}>These fees are set inside the ordering system in the database, so they cannot be changed here yet.</p></div>}
    {section === 'Payment Methods' && <div>{row('Cash on Delivery', 'Available', 'Fully working.')}{row('GCash', 'Pending only', 'Orders are recorded, but no online payment is collected yet.')}{row('Maya', 'Pending only', 'Orders are recorded, but no online payment is collected yet.')}{row('Credit / Debit Card', 'Pending only', 'Orders are recorded, but no online payment is collected yet.')}</div>}
  </Card></div></div>
}
export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash())
  const [user, setUser] = useState<string | null>(() => localStorage.getItem('kape-user'))
  const [admin, setAdmin] = useState(false)
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState('')
  const [, setCatalogVersion] = useState(0)
  const refreshCatalog = async () => {
    try {
      const remoteProducts = (await fetchProducts()).filter((item) => item.active)
      if (remoteProducts.length) {
        products.splice(0, products.length, ...remoteProducts)
        setCatalogVersion((version) => version + 1)
      }
    } catch {
      // The local organization-scoped seed remains available when public catalog RLS is not configured.
    }
  }
  useEffect(() => {
    const handler = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', handler)
    if (!window.location.hash) nav('home')
    getCurrentSession().then(async (session) => {
      if (!session) {
        await refreshCatalog()
        localStorage.removeItem('kape-user')
        localStorage.removeItem('kape-admin')
        setUser(null)
        setAdmin(false)
        return
      }
      const metadata = session.user.user_metadata || {}
      const name = metadata.full_name || session.user.email?.split('@')[0] || 'Customer'
      localStorage.setItem('kape-user', name)
      setUser(name)
      // Admin access is verified against the database (organization_members), never browser storage.
      const role = await getAdminRole(session.user.id)
      setAdmin(Boolean(role))
      await refreshCatalog()
    })
    return () => window.removeEventListener('hashchange', handler)
  }, [])
  const add = (product: Product, size: '250g' | '500g' | '1kg' = '250g', quantity = 1) => { setCart((current) => { const index = current.findIndex((i) => i.product.id === product.id && i.size === size); if (index < 0) return [...current, { product, size, quantity }]; return current.map((item, i) => i === index ? { ...item, quantity: item.quantity + quantity } : item) }); setCartOpen(true) }
  const signIn = (name: string) => { localStorage.setItem('kape-user', name); setUser(name); void refreshCatalog(); nav('home') }
  const adminRoute = route.page.startsWith('admin')
  if (route.page === 'admin-login' || (adminRoute && !admin)) return <AdminLogin onSignIn={() => { localStorage.setItem('kape-admin', 'true'); setAdmin(true); void refreshCatalog(); nav('admin-overview') }} />
  if (adminRoute) return <AdminLayout route={route} onLogout={async () => { await signOut(); localStorage.removeItem('kape-admin'); setAdmin(false); nav('admin-login') }} />
  const protectedPage = ['checkout', 'account', 'tracking'].includes(route.page)
  if (protectedPage && !user) {
    const resumeAfterSignIn = (name: string) => {
      localStorage.setItem('kape-user', name)
      setUser(name)
      void refreshCatalog()
      nav(route.page, route.id)
    }
    return <><StoreHeader user={user} cartCount={cart.reduce((s, i) => s + i.quantity, 0)} onCart={() => setCartOpen(true)} onLogout={() => {}} /><AuthPage mode="signin" onSignIn={resumeAfterSignIn} /><Footer /></>
  }
  let content: ReactNode
  if (route.page === 'shop') content = <ShopPage collection={route.id} add={(p) => add(p)} />
  else if (route.page === 'product') content = <ProductPage id={route.id} add={add} onSubscribed={() => void refreshCatalog()} />
  else if (route.page === 'signin') content = <AuthPage mode="signin" onSignIn={signIn} />
  else if (route.page === 'register') content = <AuthPage mode="register" onSignIn={signIn} />
  else if (route.page === 'checkout') content = <CheckoutPage cart={cart} complete={async (info, payment) => {
    const session = await getCurrentSession()
    if (!session) throw new Error('Your session expired. Please sign in again.')
    const order = await createOrder(cart, info, payment)
    setConfirmedOrder(order.order_number)
    setCart([])
    void refreshCatalog()
    nav('confirmation')
  }} />
  else if (route.page === 'confirmation') content = <ConfirmationPage orderNumber={confirmedOrder || undefined} />
  else if (route.page === 'tracking') content = <TrackingPage id={route.id} />
  else if (route.page === 'account') content = <AccountPage initialTab={route.id === 'subscriptions' ? 'Subscriptions' : undefined} />
  else if (['collections', 'about', 'subscribe', 'info'].includes(route.page)) content = <ContentPage type={route.page} />
  else content = <HomePage add={(p) => add(p)} />
  return <div className="app"><StoreHeader user={user} cartCount={cart.reduce((s, i) => s + i.quantity, 0)} onCart={() => setCartOpen(true)} onLogout={async () => { await signOut(); localStorage.removeItem('kape-user'); setUser(null); nav('home') }} />{content}<Footer />{cartOpen && <CartDrawer cart={cart} close={() => setCartOpen(false)} user={user} update={(index, delta) => setCart(cart.map((item, i) => i === index ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item))} remove={(index) => setCart(cart.filter((_, i) => i !== index))} />}</div>
}
