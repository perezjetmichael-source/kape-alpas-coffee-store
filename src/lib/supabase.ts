import { createClient, type Session } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../../utils/supabase/info'
import { products as sampleProducts, type Product } from '../data'

const url = import.meta.env.VITE_SUPABASE_URL || `https://${projectId}.supabase.co`
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || publicAnonKey

export const supabase = createClient(url, publishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export type RegistrationData = {
  name: string
  email: string
  phone: string
  address: string
  province: string
  city: string
  barangay: string
  zip: string
  password: string
}

export async function registerCustomer(data: RegistrationData) {
  return supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.name,
        phone: `+63${data.phone}`,
        delivery_address: {
          address_line: data.address,
          barangay: data.barangay,
          city: data.city,
          province: data.province,
          zip: data.zip,
          country: 'Philippines',
        },
      },
    },
  })
}

export const ORGANIZATION_UUID = 'e9239d64-68c8-4487-80a8-67322eb9370c' // Kape Alpas (public identifier, not a secret)
const ADMIN_ROLES = ['owner', 'admin', 'manager']

// Admin access comes ONLY from the organization_members table, which customers cannot write to.
// (The database rules enforce the same thing, so this check is for showing the right screens.)
export async function getAdminRole(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('organization_members')
    .select('role')
    .eq('user_id', userId)
    .eq('organization_id', ORGANIZATION_UUID)
    .maybeSingle()
  if (error) { console.error('[Kape Alpas] Could not verify admin access:', error.message); return null }
  return data && ADMIN_ROLES.includes(data.role) ? data.role : null
}

export async function signInCustomer(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signInAdmin(email: string, password: string) {
  const result = await supabase.auth.signInWithPassword({ email, password })
  if (result.error || !result.data.user) return result

  const role = await getAdminRole(result.data.user.id)
  if (!role) {
    await supabase.auth.signOut()
    return {
      data: { user: null, session: null },
      error: new Error('This account is not approved for the Kape Alpas Admin Portal.'),
    }
  }
  return result
}

const SIZE_LABELS: Record<number, '250g' | '500g' | '1kg'> = { 250: '250g', 500: '500g', 1000: '1kg' }

type VariantRow = { id: string; size_grams: number; price: number | string; is_active: boolean }
type ProductRow = {
  id: string
  name: string
  origin: string | null
  roast_level: string | null
  rating: number | string | null
  review_count: number | null
  image_position: string | null
  best_before_note: string | null
  storage_instructions: string | null
  is_active: boolean
  stock_quantity: number | null
  low_stock_threshold: number | null
  product_variants: VariantRow[] | null
}

// Reads the real products (with their 250g / 500g / 1kg variants) from Supabase.
// Row Level Security already limits visitors to active products only.
export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, origin, roast_level, rating, review_count, image_position, best_before_note, storage_instructions, is_active, stock_quantity, low_stock_threshold, product_variants(id, size_grams, price, is_active)')

  if (error) {
    console.error('[Kape Alpas] Could not load products from Supabase:', error.message)
    throw error
  }

  // Keep the same display order as the original design (left-to-right on the product image).
  const rows = ((data || []) as unknown as ProductRow[]).slice().sort(
    (a, b) => parseFloat(a.image_position ?? '0') - parseFloat(b.image_position ?? '0'),
  )

  return rows.map((row, index) => {
    const prices = { '250g': 0, '500g': 0, '1kg': 0 }
    const variantIds: NonNullable<Product['variantIds']> = {}
    for (const variant of row.product_variants || []) {
      const label = SIZE_LABELS[variant.size_grams]
      if (!label || !variant.is_active) continue
      prices[label] = Number(variant.price)
      variantIds[label] = variant.id
    }
    // Customers cannot read the suppliers table, so the supplier name still comes from the local sample.
    const supplier = sampleProducts.find((item) => item.name === row.name)?.supplier ?? ''
    return {
      id: index + 1, // simple number used only for page links; the real database ID is in `uuid`
      uuid: row.id,
      variantIds,
      organization_id: 1,
      name: row.name,
      origin: row.origin ?? '',
      roast: (row.roast_level ?? 'Medium') as Product['roast'],
      prices,
      stock: Number(row.stock_quantity ?? 0),
      supplier,
      bestBefore: row.best_before_note ?? '6 months from roast date',
      storage: row.storage_instructions ?? 'Keep sealed in a cool, dry place away from sunlight.',
      rating: Number(row.rating ?? 0),
      reviews: Number(row.review_count ?? 0),
      imagePosition: row.image_position ?? `${10 + index * 17}% center`,
      active: row.is_active !== false,
      lowThreshold: Number(row.low_stock_threshold ?? 20),
    }
  })
}

export type CheckoutInfo = {
  email: string
  phone: string
  firstName: string
  lastName: string
  address: string
  barangay: string
  city: string
  province: string
  zip: string
}

// Places an order through the database function `place_kape_order`.
// The database re-checks prices, stock, and the signed-in user, so the browser cannot fake them.
export async function createOrder(
  items: Array<{ product: Product; size: '250g' | '500g' | '1kg'; quantity: number }>,
  info: CheckoutInfo,
  paymentMethod: string,
) {
  if (!items.length) throw new Error('Your cart is empty.')

  const lines = items.map((item) => {
    const variantId = item.product.variantIds?.[item.size]
    if (!variantId) throw new Error('The store is still loading its products. Please refresh the page and try again.')
    return { variant_id: variantId, quantity: item.quantity }
  })

  const subtotal = items.reduce((sum, item) => sum + item.product.prices[item.size] * item.quantity, 0)

  const { data, error } = await supabase.rpc('place_kape_order', {
    p_items: lines,
    p_shipping_address: {
      recipient_name: `${info.firstName} ${info.lastName}`.trim(),
      phone: info.phone.trim(),
      address_line1: info.address.trim(),
      barangay: info.barangay.trim(),
      city: info.city.trim(),
      province: info.province.trim(),
      postal_code: info.zip.trim(),
    },
    p_shipping_fee: subtotal >= 1500 ? 0 : 150,
    p_payment_method: paymentMethod,
  })

  if (error) throw new Error(error.message)
  return data as { order_id: string; order_number: string; subtotal: number; shipping_fee: number; total_amount: number }
}

export type MyOrder = {
  id: string
  order_number: string
  status: string
  subtotal: number | string
  shipping_fee: number | string
  total_amount: number | string
  placed_at: string
  shipping_address: Record<string, string> | null
  order_items: Array<{ product_name: string; variant_label: string | null; quantity: number; unit_price: number | string; line_total: number | string; product_variant_id: string | null }>
  payments: Array<{ status: string; payment_method: string | null }>
  deliveries: Array<{ status: string; courier: string | null; tracking_number: string | null }>
}

// Reads ONLY the signed-in customer's own orders (newest first).
export async function fetchMyOrders(): Promise<MyOrder[]> {
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData.session?.user.id
  if (!userId) return []

  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('id')
    .eq('auth_user_id', userId)
    .maybeSingle()
  if (customerError) { console.error('[Kape Alpas] Could not load customer record:', customerError.message); throw new Error(customerError.message) }
  if (!customer) return []

  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, subtotal, shipping_fee, total_amount, placed_at, shipping_address, order_items(product_name, variant_label, quantity, unit_price, line_total, product_variant_id), payments(status, payment_method), deliveries(status, courier, tracking_number)')
    .eq('customer_id', customer.id)
    .order('placed_at', { ascending: false })
  if (error) { console.error('[Kape Alpas] Could not load orders:', error.message); throw new Error(error.message) }
  return (data || []) as unknown as MyOrder[]
}

// ---------- Admin (read-only) data. The database only returns these rows to organization admins. ----------
export type AdminOrder = {
  id: string
  order_number: string
  status: string
  subtotal: number | string
  shipping_fee: number | string
  total_amount: number | string
  placed_at: string
  customers: { full_name: string; email: string | null } | null
  order_items: Array<{ product_name: string; variant_label: string | null; quantity: number; unit_price: number | string; line_total: number | string; product_variant_id: string | null }>
  payments: Array<{ status: string; payment_method: string | null }>
}

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, subtotal, shipping_fee, total_amount, placed_at, customers(full_name, email), order_items(product_name, variant_label, quantity, unit_price, line_total), payments(status, payment_method)')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('placed_at', { ascending: false })
  if (error) { console.error('[Kape Alpas] Could not load admin orders:', error.message); throw new Error(error.message) }
  return ((data || []) as unknown as Array<Record<string, unknown>>).map((row) => ({
    ...(row as unknown as AdminOrder),
    customers: (Array.isArray(row.customers) ? row.customers[0] : row.customers) as AdminOrder['customers'] ?? null,
  }))
}

// Changes an order's status through the database function `admin_update_order_status`.
// The database checks that you are an admin, only allows sensible moves, updates the delivery and
// payment, and puts stock back when an order is cancelled.
export async function updateOrderStatus(orderId: string, newStatus: string): Promise<void> {
  const { error } = await supabase.rpc('admin_update_order_status', { p_order_id: orderId, p_new_status: newStatus })
  if (error) { console.error('[Kape Alpas] Could not update order status:', error.message); throw new Error(error.message) }
}

export type AdminCustomer = {
  id: string
  full_name: string
  email: string | null
  orders: Array<{ total_amount: number | string; status: string }>
  subscriptions: Array<{ status: string }>
}

export async function fetchAdminCustomers(): Promise<AdminCustomer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('id, full_name, email, orders(total_amount, status), subscriptions(status)')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('created_at', { ascending: false })
  if (error) { console.error('[Kape Alpas] Could not load customers:', error.message); throw new Error(error.message) }
  return (data || []) as unknown as AdminCustomer[]
}

export async function fetchAdminSubscriptionStatuses(): Promise<string[]> {
  const { data, error } = await supabase.from('subscriptions').select('status').eq('organization_id', ORGANIZATION_UUID)
  if (error) { console.error('[Kape Alpas] Could not load subscriptions:', error.message); throw new Error(error.message) }
  return (data || []).map((row) => String(row.status))
}

export async function getCurrentSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function signOut() {
  return supabase.auth.signOut()
}
// ---------------------------------------------------------------------------
// Admin: products (add, edit, hide/show). The database rules only let organization admins write.
// ---------------------------------------------------------------------------
export type SizeKey = '250g' | '500g' | '1kg'
const SIZE_GRAMS: Record<SizeKey, number> = { '250g': 250, '500g': 500, '1kg': 1000 }
const SIZE_KEYS: SizeKey[] = ['250g', '500g', '1kg']

export type AdminProduct = {
  id: string
  name: string
  origin: string
  roast: string
  stock: number
  lowThreshold: number
  active: boolean
  supplierId: string | null
  bestBefore: string
  storage: string
  imagePosition: string
  prices: Record<SizeKey, number>
  variantIds: Partial<Record<SizeKey, string>>
}

export type ProductInput = {
  name: string
  origin: string
  roast: string
  stock: number
  lowThreshold: number
  supplierId: string | null
  bestBefore: string
  storage: string
  prices: Record<SizeKey, number>
}

type AdminProductRow = {
  id: string; name: string; origin: string | null; roast_level: string | null
  stock_quantity: number | null; low_stock_threshold: number | null; is_active: boolean
  supplier_id: string | null; best_before_note: string | null; storage_instructions: string | null
  image_position: string | null; created_at: string
  product_variants: Array<{ id: string; size_grams: number; price: number | string }> | null
}

// Admins can also see hidden (inactive) products.
export async function fetchAdminProducts(): Promise<AdminProduct[]> {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, origin, roast_level, stock_quantity, low_stock_threshold, is_active, supplier_id, best_before_note, storage_instructions, image_position, created_at, product_variants(id, size_grams, price)')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('created_at', { ascending: true })
  if (error) { console.error('[Kape Alpas] Could not load admin products:', error.message); throw new Error(error.message) }
  return ((data || []) as unknown as AdminProductRow[]).map((row, index) => {
    const prices: Record<SizeKey, number> = { '250g': 0, '500g': 0, '1kg': 0 }
    const variantIds: Partial<Record<SizeKey, string>> = {}
    for (const variant of row.product_variants || []) {
      const key = SIZE_KEYS.find((size) => SIZE_GRAMS[size] === variant.size_grams)
      if (!key) continue
      prices[key] = Number(variant.price)
      variantIds[key] = variant.id
    }
    return {
      id: row.id,
      name: row.name,
      origin: row.origin ?? '',
      roast: row.roast_level ?? 'Medium',
      stock: Number(row.stock_quantity ?? 0),
      lowThreshold: Number(row.low_stock_threshold ?? 20),
      active: row.is_active !== false,
      supplierId: row.supplier_id,
      bestBefore: row.best_before_note ?? '',
      storage: row.storage_instructions ?? '',
      imagePosition: row.image_position ?? `${10 + index * 17}% center`,
      prices,
      variantIds,
    }
  })
}

// Names for the Supplier drop-down (admins can read suppliers). Inactive ones are included so a product
// that uses one never loses it by accident when it is saved.
export async function fetchSupplierOptions(): Promise<Array<{ id: string; name: string; active: boolean }>> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('id, name, is_active')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('name', { ascending: true })
  if (error) { console.error('[Kape Alpas] Could not load suppliers:', error.message); throw new Error(error.message) }
  return ((data || []) as Array<{ id: string; name: string; is_active: boolean }>).map((row) => ({ id: row.id, name: row.name, active: row.is_active !== false }))
}

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'product'

// Adds a new product (id omitted) or saves changes to an existing one (id given).
export async function saveProduct(input: ProductInput, id?: string, existingVariantIds: Partial<Record<SizeKey, string>> = {}): Promise<void> {
  const fields = {
    name: input.name,
    origin: input.origin || null,
    roast_level: input.roast,
    stock_quantity: input.stock,
    low_stock_threshold: input.lowThreshold,
    supplier_id: input.supplierId,
    best_before_note: input.bestBefore || null,
    storage_instructions: input.storage || null,
  }

  let productId = id
  let createdNow = false
  if (!productId) {
    // New product: the web address name (slug) must be unique, so retry once with a short suffix.
    let slug = slugify(input.name)
    for (let attempt = 0; attempt < 2; attempt++) {
      const { data, error } = await supabase
        .from('products')
        .insert({ ...fields, organization_id: ORGANIZATION_UUID, slug, is_active: true })
        .select('id')
        .single()
      if (!error && data) { productId = data.id; createdNow = true; break }
      if (error?.code === '23505' && attempt === 0) { slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`; continue }
      console.error('[Kape Alpas] Could not add product:', error?.message)
      throw new Error(error?.message || 'Could not add the product.')
    }
  } else {
    const { error } = await supabase.from('products').update(fields).eq('id', productId)
    if (error) { console.error('[Kape Alpas] Could not save product:', error.message); throw new Error(error.message) }
  }

  // Prices live on the three size variants (250g / 500g / 1kg).
  for (const key of SIZE_KEYS) {
    const variantId = existingVariantIds[key]
    const result = variantId
      ? await supabase.from('product_variants').update({ price: input.prices[key] }).eq('id', variantId)
      : await supabase.from('product_variants').insert({ product_id: productId, size_grams: SIZE_GRAMS[key], price: input.prices[key], is_active: true })
    if (result.error) {
      console.error('[Kape Alpas] Could not save product price:', result.error.message)
      // A brand-new product without prices would be broken, so remove it again.
      if (createdNow && productId) await supabase.from('products').delete().eq('id', productId)
      throw new Error(`Could not save the ${key} price: ${result.error.message}`)
    }
  }
}

// "Hide from store" / "Show in store". Nothing is deleted, so order history stays intact.
export async function setProductActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabase.from('products').update({ is_active: active }).eq('id', id)
  if (error) { console.error('[Kape Alpas] Could not change product visibility:', error.message); throw new Error(error.message) }
}

// ---------------------------------------------------------------------------
// Admin: suppliers (add, edit, deactivate). The database rules only let organization admins write.
// ---------------------------------------------------------------------------
export type AdminSupplier = {
  id: string
  name: string
  contactName: string
  email: string
  phone: string
  address: string
  notes: string
  active: boolean
  productCount: number
}

export type SupplierInput = { name: string; contactName: string; email: string; phone: string; address: string; notes: string }

type SupplierRow = {
  id: string; name: string; contact_name: string | null; email: string | null; phone: string | null
  address: string | null; notes: string | null; is_active: boolean; products: Array<{ count: number }> | null
}

export async function fetchAdminSuppliers(): Promise<AdminSupplier[]> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('id, name, contact_name, email, phone, address, notes, is_active, products(count)')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('name', { ascending: true })
  if (error) { console.error('[Kape Alpas] Could not load admin suppliers:', error.message); throw new Error(error.message) }
  return ((data || []) as unknown as SupplierRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    contactName: row.contact_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    notes: row.notes ?? '',
    active: row.is_active !== false,
    productCount: Number(row.products?.[0]?.count ?? 0),
  }))
}

// Adds a new supplier (id omitted) or saves changes to an existing one (id given).
export async function saveSupplier(input: SupplierInput, id?: string): Promise<void> {
  const fields = {
    name: input.name,
    contact_name: input.contactName || null,
    email: input.email || null,
    phone: input.phone || null,
    address: input.address || null,
    notes: input.notes || null,
  }
  const { error } = id
    ? await supabase.from('suppliers').update(fields).eq('id', id)
    : await supabase.from('suppliers').insert({ ...fields, organization_id: ORGANIZATION_UUID, is_active: true })
  if (error) { console.error('[Kape Alpas] Could not save supplier:', error.message); throw new Error(error.message) }
}

// Suppliers are deactivated, not deleted, so existing products and batches keep their link.
export async function setSupplierActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabase.from('suppliers').update({ is_active: active }).eq('id', id)
  if (error) { console.error('[Kape Alpas] Could not change supplier status:', error.message); throw new Error(error.message) }
}

// ---------------------------------------------------------------------------
// Admin: stock adjustments. The database function `admin_adjust_stock` checks that you are an admin,
// refuses a change that would take stock below 0, changes the stock and writes the history row together.
// ---------------------------------------------------------------------------
export type StockAdjustment = {
  id: string
  productName: string
  change: number
  before: number
  after: number
  reason: string
  by: string
  at: string
}

type StockAdjustmentRow = {
  id: string; product_name: string; change_quantity: number; stock_before: number; stock_after: number
  reason: string; adjusted_by_name: string | null; created_at: string
}

export async function fetchStockAdjustments(limit = 15): Promise<StockAdjustment[]> {
  const { data, error } = await supabase
    .from('stock_adjustments')
    .select('id, product_name, change_quantity, stock_before, stock_after, reason, adjusted_by_name, created_at')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) { console.error('[Kape Alpas] Could not load stock history:', error.message); throw new Error(error.message) }
  return ((data || []) as StockAdjustmentRow[]).map((row) => ({
    id: row.id,
    productName: row.product_name,
    change: row.change_quantity,
    before: row.stock_before,
    after: row.stock_after,
    reason: row.reason,
    by: row.adjusted_by_name ?? 'Admin',
    at: row.created_at,
  }))
}

export async function adjustStock(productId: string, change: number, reason: string): Promise<{ before: number; after: number }> {
  const { data, error } = await supabase.rpc('admin_adjust_stock', { p_product_id: productId, p_change: change, p_reason: reason })
  if (error) { console.error('[Kape Alpas] Could not adjust stock:', error.message); throw new Error(error.message) }
  return { before: Number(data?.stock_before ?? 0), after: Number(data?.stock_after ?? 0) }
}

// ---------- Team and organization (read-only) ----------
export type TeamMember = { id: string; name: string; email: string | null; role: string; since: string; isYou: boolean }

// Lists the people who can use the Admin Portal. The database only lets admins read this list, and nobody can change it from the app.
// Other people's names are private (profiles can only be read by their owner), so only your own row shows a name.
export async function fetchTeamMembers(): Promise<TeamMember[]> {
  const session = await getCurrentSession()
  const { data, error } = await supabase
    .from('organization_members')
    .select('id, user_id, role, created_at')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('created_at', { ascending: true })
  if (error) { console.error('[Kape Alpas] Could not load team members:', error.message); throw new Error(error.message) }
  const me = session?.user
  return (data || []).map((row) => {
    const isYou = Boolean(me && row.user_id === me.id)
    const metadata = (me?.user_metadata || {}) as { full_name?: string }
    return {
      id: String(row.id),
      name: isYou ? (metadata.full_name || me?.email?.split('@')[0] || 'You') : 'Team member',
      email: isYou ? (me?.email ?? null) : null,
      role: String(row.role),
      since: String(row.created_at),
      isYou,
    }
  })
}

export type OrganizationInfo = { name: string; legalName: string | null; email: string | null; phone: string | null }

export async function fetchOrganization(): Promise<OrganizationInfo | null> {
  const { data, error } = await supabase
    .from('organizations')
    .select('name, legal_name, contact_email, contact_phone')
    .eq('id', ORGANIZATION_UUID)
    .maybeSingle()
  if (error) { console.error('[Kape Alpas] Could not load organization:', error.message); throw new Error(error.message) }
  return data ? { name: String(data.name), legalName: data.legal_name ?? null, email: data.contact_email ?? null, phone: data.contact_phone ?? null } : null
}

export async function updateOrganization(input: OrganizationInfo): Promise<void> {
  const { error } = await supabase.from('organizations').update({
    name: input.name.trim(),
    legal_name: input.legalName?.trim() || null,
    contact_email: input.email?.trim() || null,
    contact_phone: input.phone?.trim() || null,
    updated_at: new Date().toISOString(),
  }).eq('id', ORGANIZATION_UUID)
  if (error) { console.error('[Kape Alpas] Could not update organization:', error.message); throw new Error(error.message) }
}

// ---------- Subscribe & Save ----------
// Every change goes through a database function that checks the signed-in user, prices, stock and the 15% discount.
export type SubscriptionFrequency = 'biweekly' | 'monthly' | 'every_two_months'
export const FREQUENCY_OPTIONS: Array<{ value: SubscriptionFrequency; label: string }> = [
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'every_two_months', label: 'Every 2 months' },
]
export const frequencyLabel = (value: string) => FREQUENCY_OPTIONS.find((item) => item.value === value)?.label ?? (value === 'weekly' ? 'Every week' : value)

export type SubscriptionRow = {
  id: string
  quantity: number
  frequency: string
  status: string
  next_delivery_date: string | null
  product_variants: { size_grams: number; price: number | string; products: { name: string } | null } | null
}

export type AdminSubscription = SubscriptionRow & {
  customers: { full_name: string; email: string | null } | null
}

const SUBSCRIPTION_SELECT = 'id, quantity, frequency, status, next_delivery_date, product_variants(size_grams, price, products(name))'

export async function subscribeToCoffee(
  product: Product,
  size: '250g' | '500g' | '1kg',
  quantity: number,
  frequency: SubscriptionFrequency,
  info: CheckoutInfo,
) {
  const variantId = product.variantIds?.[size]
  if (!variantId) throw new Error('The store is still loading its products. Please refresh the page and try again.')
  const { data, error } = await supabase.rpc('subscribe_kape', {
    p_variant_id: variantId,
    p_quantity: quantity,
    p_frequency: frequency,
    p_shipping_address: {
      recipient_name: `${info.firstName} ${info.lastName}`.trim(),
      phone: info.phone.trim(),
      address_line1: info.address.trim(),
      barangay: info.barangay.trim(),
      city: info.city.trim(),
      province: info.province.trim(),
      postal_code: info.zip.trim(),
    },
  })
  if (error) throw new Error(error.message)
  return data as { order_id: string; order_number: string; subtotal: number; discount_amount: number; shipping_fee: number; total_amount: number; subscription_id: string; next_delivery_date: string }
}

// Only the signed-in customer's own subscriptions (an admin account would otherwise see everybody's).
export async function fetchMySubscriptions(): Promise<SubscriptionRow[]> {
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData.session?.user.id
  if (!userId) return []
  const { data: customer, error: customerError } = await supabase.from('customers').select('id').eq('auth_user_id', userId).maybeSingle()
  if (customerError) { console.error('[Kape Alpas] Could not load customer record:', customerError.message); throw new Error(customerError.message) }
  if (!customer) return []
  const { data, error } = await supabase.from('subscriptions').select(SUBSCRIPTION_SELECT).eq('customer_id', customer.id).order('created_at', { ascending: false })
  if (error) { console.error('[Kape Alpas] Could not load subscriptions:', error.message); throw new Error(error.message) }
  return (data || []) as unknown as SubscriptionRow[]
}

const SUBSCRIPTION_FUNCTIONS = {
  pause: 'pause_kape_subscription',
  resume: 'resume_kape_subscription',
  skip: 'skip_kape_subscription',
  cancel: 'cancel_kape_subscription',
} as const

export async function changeMySubscription(action: keyof typeof SUBSCRIPTION_FUNCTIONS, subscriptionId: string) {
  const { error } = await supabase.rpc(SUBSCRIPTION_FUNCTIONS[action], { p_subscription_id: subscriptionId })
  if (error) { console.error('[Kape Alpas] Subscription change failed:', error.message); throw new Error(error.message) }
}

export async function fetchAdminSubscriptions(): Promise<AdminSubscription[]> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select(`${SUBSCRIPTION_SELECT}, customers(full_name, email)`)
    .eq('organization_id', ORGANIZATION_UUID)
    .order('next_delivery_date', { ascending: true, nullsFirst: false })
  if (error) { console.error('[Kape Alpas] Could not load admin subscriptions:', error.message); throw new Error(error.message) }
  return (data || []) as unknown as AdminSubscription[]
}

// Creates the order for one due delivery (15% off, stock taken, next date moved forward).
export async function createSubscriptionOrder(subscriptionId: string) {
  const { data, error } = await supabase.rpc('admin_create_subscription_order', { p_subscription_id: subscriptionId })
  if (error) { console.error('[Kape Alpas] Could not create subscription order:', error.message); throw new Error(error.message) }
  return data as { order_id: string; order_number: string; total_amount: number; next_delivery_date: string }
}


export async function submitReview(productId: string, rating: number, title: string, body: string) {
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData.session?.user.id
  if (!userId) throw new Error('Please sign in to submit a review.')
  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('id')
    .eq('auth_user_id', userId)
    .maybeSingle()
  if (customerError) throw new Error(customerError.message)
  if (!customer) throw new Error('Your customer profile could not be found.')
  const { error } = await supabase.from('reviews').insert({
    organization_id: ORGANIZATION_UUID,
    product_id: productId,
    customer_id: customer.id,
    rating,
    title: title.trim() || null,
    body: body.trim() || null,
    is_published: true,
  })
  if (error) {
    console.error('[Kape Alpas] Could not submit review:', error.message)
    if (error.code === '23505' || error.message.toLowerCase().includes('reviews_product_id_customer_id_key')) {
      throw new Error('You have already reviewed this coffee. Each customer can submit one review per product.')
    }
    throw new Error(error.message)
  }
}

export type PublicReview = {
  id: string
  rating: number
  title: string | null
  body: string | null
  created_at: string
  product_name: string
}

// Public visitors can see only reviews that an admin has published.
export async function fetchPublishedReviews(): Promise<PublicReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, rating, title, body, created_at, products(name)')
    .eq('organization_id', ORGANIZATION_UUID)
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(6)
  if (error) {
    console.error('[Kape Alpas] Could not load published reviews:', error.message)
    throw error
  }
  return ((data || []) as Array<{ id: string; rating: number; title: string | null; body: string | null; created_at: string; products: { name: string } | { name: string }[] | null }>).map((row) => ({
    id: row.id,
    rating: Number(row.rating),
    title: row.title,
    body: row.body,
    created_at: row.created_at,
    product_name: Array.isArray(row.products) ? row.products[0]?.name ?? 'Kape Alpas coffee' : row.products?.name ?? 'Kape Alpas coffee',
  }))
}


export async function fetchProductReviews(productId: string): Promise<PublicReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, rating, title, body, created_at, products(name)')
    .eq('organization_id', ORGANIZATION_UUID)
    .eq('product_id', productId)
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) {
    console.error('[Kape Alpas] Could not load product reviews:', error.message)
    throw error
  }
  return ((data || []) as Array<{ id: string; rating: number; title: string | null; body: string | null; created_at: string; products: { name: string } | { name: string }[] | null }>).map((row) => ({
    id: row.id,
    rating: Number(row.rating),
    title: row.title,
    body: row.body,
    created_at: row.created_at,
    product_name: Array.isArray(row.products) ? row.products[0]?.name ?? 'Kape Alpas coffee' : row.products?.name ?? 'Kape Alpas coffee',
  }))
}

export type AdminReview = {
  id: string
  product_id: string
  customer_id: string
  rating: number
  title: string | null
  body: string | null
  is_published: boolean
  created_at: string
  products: { name: string } | null
  customers: { full_name: string; email: string | null } | null
}

export async function fetchAdminReviews(): Promise<AdminReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, product_id, customer_id, rating, title, body, is_published, created_at, products(name), customers(full_name, email)')
    .eq('organization_id', ORGANIZATION_UUID)
    .order('created_at', { ascending: false })
  if (error) {
    console.error('[Kape Alpas] Could not load reviews:', error.message)
    throw error
  }
  return ((data || []) as unknown as Array<Record<string, unknown>>).map((row) => ({
    ...(row as unknown as AdminReview),
    products: (Array.isArray(row.products) ? row.products[0] : row.products) as AdminReview['products'] ?? null,
    customers: (Array.isArray(row.customers) ? row.customers[0] : row.customers) as AdminReview['customers'] ?? null,
    rating: Number(row.rating),
  }))
}

export async function setReviewPublished(reviewId: string, published: boolean) {
  const { error } = await supabase
    .from('reviews')
    .update({ is_published: published })
    .eq('id', reviewId)
    .eq('organization_id', ORGANIZATION_UUID)
  if (error) {
    console.error('[Kape Alpas] Could not update review visibility:', error.message)
    throw new Error(error.message)
  }
}

