export const ORGANIZATION_ID = 1

export type Product = {
  id: number
  organization_id: number
  name: string
  origin: string
  roast: 'Light' | 'Medium' | 'Medium-Dark' | 'Dark'
  prices: Record<'250g' | '500g' | '1kg', number>
  stock: number
  supplier: string
  bestBefore: string
  storage: string
  rating: number
  reviews: number
  imagePosition: string
  active: boolean
  lowThreshold: number
  uuid?: string
  variantIds?: Partial<Record<'250g' | '500g' | '1kg', string>>
}

export const organization = {
  id: ORGANIZATION_ID,
  organization_id: ORGANIZATION_ID,
  name: 'Kape Alpas',
  company: 'Agila Corp.',
}

export const products: Product[] = [
  { id: 1, organization_id: 1, name: 'Benguet Arabica', origin: 'Benguet, Cordillera', roast: 'Medium', prices: { '250g': 520, '500g': 980, '1kg': 1860 }, stock: 142, supplier: 'Buguias Highland Cooperative', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.9, reviews: 128, imagePosition: '10% center', active: true, lowThreshold: 25 },
  { id: 2, organization_id: 1, name: 'Sagada Arabica', origin: 'Sagada, Mountain Province', roast: 'Dark', prices: { '250g': 560, '500g': 1060, '1kg': 2010 }, stock: 18, supplier: 'Sagada Mountain Growers', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.8, reviews: 94, imagePosition: '29% center', active: true, lowThreshold: 25 },
  { id: 3, organization_id: 1, name: 'Batangas Liberica (Barako)', origin: 'Batangas', roast: 'Dark', prices: { '250g': 480, '500g': 910, '1kg': 1720 }, stock: 0, supplier: 'Lipa Coffee Farmers Association', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.9, reviews: 167, imagePosition: '47% center', active: true, lowThreshold: 20 },
  { id: 4, organization_id: 1, name: 'Kalinga Robusta', origin: 'Kalinga', roast: 'Medium-Dark', prices: { '250g': 420, '500g': 790, '1kg': 1490 }, stock: 12, supplier: 'Kalinga Forest Farms', bestBefore: '7 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.7, reviews: 73, imagePosition: '65% center', active: true, lowThreshold: 20 },
  { id: 7, organization_id: 1, name: 'Benguet Robusta', origin: 'Benguet, Cordillera', roast: 'Medium-Dark', prices: { '250g': 420, '500g': 790, '1kg': 1490 }, stock: 24, supplier: 'Buguias Highland Cooperative', bestBefore: '7 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '82% center', active: true, lowThreshold: 20 },
  { id: 8, organization_id: 1, name: 'Benguet Liberica', origin: 'Benguet, Cordillera', roast: 'Dark', prices: { '250g': 480, '500g': 910, '1kg': 1720 }, stock: 24, supplier: 'Buguias Highland Cooperative', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '95% center', active: true, lowThreshold: 20 },
  { id: 9, organization_id: 1, name: 'Benguet Excelsa', origin: 'Benguet, Cordillera', roast: 'Medium-Dark', prices: { '250g': 500, '500g': 950, '1kg': 1800 }, stock: 24, supplier: 'Buguias Highland Cooperative', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '10% center', active: true, lowThreshold: 20 },
  { id: 10, organization_id: 1, name: 'Sagada Robusta', origin: 'Sagada, Mountain Province', roast: 'Medium-Dark', prices: { '250g': 420, '500g': 790, '1kg': 1490 }, stock: 24, supplier: 'Sagada Mountain Growers', bestBefore: '7 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '82% center', active: true, lowThreshold: 20 },
  { id: 11, organization_id: 1, name: 'Sagada Liberica', origin: 'Sagada, Mountain Province', roast: 'Dark', prices: { '250g': 480, '500g': 910, '1kg': 1720 }, stock: 24, supplier: 'Sagada Mountain Growers', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '95% center', active: true, lowThreshold: 20 },
  { id: 12, organization_id: 1, name: 'Sagada Excelsa', origin: 'Sagada, Mountain Province', roast: 'Medium-Dark', prices: { '250g': 500, '500g': 950, '1kg': 1800 }, stock: 24, supplier: 'Sagada Mountain Growers', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '10% center', active: true, lowThreshold: 20 },
  { id: 13, organization_id: 1, name: 'Batangas Arabica', origin: 'Batangas', roast: 'Medium', prices: { '250g': 520, '500g': 980, '1kg': 1860 }, stock: 24, supplier: 'Lipa Coffee Farmers Association', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '82% center', active: true, lowThreshold: 20 },
  { id: 14, organization_id: 1, name: 'Batangas Robusta', origin: 'Batangas', roast: 'Medium-Dark', prices: { '250g': 420, '500g': 790, '1kg': 1490 }, stock: 24, supplier: 'Lipa Coffee Farmers Association', bestBefore: '7 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '95% center', active: true, lowThreshold: 20 },
  { id: 15, organization_id: 1, name: 'Batangas Excelsa', origin: 'Batangas', roast: 'Medium-Dark', prices: { '250g': 500, '500g': 950, '1kg': 1800 }, stock: 24, supplier: 'Lipa Coffee Farmers Association', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '10% center', active: true, lowThreshold: 20 },
  { id: 16, organization_id: 1, name: 'Kalinga Arabica', origin: 'Kalinga', roast: 'Medium', prices: { '250g': 520, '500g': 980, '1kg': 1860 }, stock: 24, supplier: 'Kalinga Forest Farms', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '82% center', active: true, lowThreshold: 20 },
  { id: 17, organization_id: 1, name: 'Kalinga Liberica', origin: 'Kalinga', roast: 'Dark', prices: { '250g': 480, '500g': 910, '1kg': 1720 }, stock: 24, supplier: 'Kalinga Forest Farms', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '95% center', active: true, lowThreshold: 20 },
  { id: 18, organization_id: 1, name: 'Kalinga Excelsa', origin: 'Kalinga', roast: 'Medium-Dark', prices: { '250g': 500, '500g': 950, '1kg': 1800 }, stock: 24, supplier: 'Kalinga Forest Farms', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 0, reviews: 0, imagePosition: '10% center', active: true, lowThreshold: 20 },
  // Retained for historical order/report references, but hidden from the active catalog.
  { id: 5, organization_id: 1, name: 'Mt. Apo Arabica', origin: 'Davao', roast: 'Medium', prices: { '250g': 590, '500g': 1120, '1kg': 2130 }, stock: 21, supplier: 'Mt. Apo Smallholder Network', bestBefore: '6 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.9, reviews: 112, imagePosition: '82% center', active: false, lowThreshold: 25 },
  { id: 6, organization_id: 1, name: 'Bukidnon Arabica', origin: 'Bukidnon', roast: 'Light', prices: { '250g': 540, '500g': 1020, '1kg': 1940 }, stock: 64, supplier: 'Bukidnon Coffee Council', bestBefore: '5 months from roast date', storage: 'Keep sealed in a cool, dry place away from sunlight.', rating: 4.8, reviews: 86, imagePosition: '95% center', active: false, lowThreshold: 20 },
]

export const suppliers = [
  { id: 1, organization_id: 1, name: 'Buguias Highland Cooperative', contact: 'cooperative@buguias.ph', origin: 'Benguet', batches: 8 },
  { id: 2, organization_id: 1, name: 'Sagada Mountain Growers', contact: 'growers@sagada.ph', origin: 'Sagada', batches: 5 },
  { id: 3, organization_id: 1, name: 'Lipa Coffee Farmers Association', contact: 'farmers@lipa.ph', origin: 'Batangas', batches: 6 },
  { id: 4, organization_id: 1, name: 'Kalinga Forest Farms', contact: 'farms@kalinga.ph', origin: 'Kalinga', batches: 4 },
]

export const customers = [
  { id: 1, organization_id: 1, name: 'Mika Santos', email: 'mika@example.com', orders: 8, spent: 12840, subscription: 'Active' },
  { id: 2, organization_id: 1, name: 'Carlo Reyes', email: 'carlo@example.com', orders: 5, spent: 9360, subscription: 'Paused' },
  { id: 3, organization_id: 1, name: 'Ana Villanueva', email: 'ana@example.com', orders: 11, spent: 18420, subscription: 'Active' },
  { id: 4, organization_id: 1, name: 'Luis Dela Cruz', email: 'luis@example.com', orders: 3, spent: 4750, subscription: 'None' },
]

export const inventoryBatches = products.map((product, index) => ({
  id: index + 1,
  organization_id: 1,
  product_id: product.id,
  batch: `KA-B${String(index + 41).padStart(3, '0')}`,
  roastDate: `2026-08-${String(14 - index).padStart(2, '0')}`,
  bestBefore: `2027-0${index < 3 ? 2 : 3}-${String(14 - index).padStart(2, '0')}`,
  stock: product.stock,
  unitsReceived: 180 - index * 12,
  unitsSold: 80 + index * 9,
}))

export const orders = [
  { id: 'KA-2026-0001', organization_id: 1, customer_id: 1, date: '2026-08-18', status: 'Processing', channel: 'Direct', total: 2520, items: [{ organization_id: 1, product_id: 1, quantity: 2, revenue: 1040 }, { organization_id: 1, product_id: 2, quantity: 1, revenue: 1060 }, { organization_id: 1, product_id: 4, quantity: 1, revenue: 420 }] },
  { id: 'KA-2026-0002', organization_id: 1, customer_id: 2, date: '2026-08-17', status: 'Packed', channel: 'Subscription', total: 3213, items: [{ organization_id: 1, product_id: 5, quantity: 2, revenue: 1904 }, { organization_id: 1, product_id: 6, quantity: 1, revenue: 867 }, { organization_id: 1, product_id: 4, quantity: 1, revenue: 442 }] },
  { id: 'KA-2026-0003', organization_id: 1, customer_id: 3, date: '2026-08-15', status: 'Shipped', channel: 'Wholesale', total: 12600, items: [{ organization_id: 1, product_id: 1, quantity: 10, revenue: 5200 }, { organization_id: 1, product_id: 3, quantity: 10, revenue: 4800 }, { organization_id: 1, product_id: 4, quantity: 6, revenue: 2600 }] },
  { id: 'KA-2026-0004', organization_id: 1, customer_id: 4, date: '2026-08-12', status: 'Delivered', channel: 'Direct', total: 4230, items: [{ organization_id: 1, product_id: 5, quantity: 3, revenue: 1770 }, { organization_id: 1, product_id: 2, quantity: 2, revenue: 1120 }, { organization_id: 1, product_id: 6, quantity: 2, revenue: 1340 }] },
  { id: 'KA-2026-0005', organization_id: 1, customer_id: 1, date: '2026-08-10', status: 'Pending', channel: 'Subscription', total: 2797, items: [{ organization_id: 1, product_id: 1, quantity: 2, revenue: 884 }, { organization_id: 1, product_id: 2, quantity: 2, revenue: 952 }, { organization_id: 1, product_id: 6, quantity: 2, revenue: 961 }] },
  { id: 'KA-2026-0006', organization_id: 1, customer_id: 3, date: '2026-08-06', status: 'Pending', channel: 'Wholesale', total: 15400, items: [{ organization_id: 1, product_id: 2, quantity: 10, revenue: 5600 }, { organization_id: 1, product_id: 5, quantity: 10, revenue: 5900 }, { organization_id: 1, product_id: 6, quantity: 8, revenue: 3900 }] },
]

export const subscriptions = [
  { id: 1, organization_id: 1, customer_id: 1, product_id: 1, status: 'Active', monthly_value: 884 },
  { id: 2, organization_id: 1, customer_id: 2, product_id: 5, status: 'Paused', monthly_value: 952 },
  { id: 3, organization_id: 1, customer_id: 3, product_id: 6, status: 'Active', monthly_value: 867 },
]

export const salesTotal = orders.reduce((sum, order) => sum + order.total, 0)
export const channelTotals = ['Wholesale', 'Subscription', 'Direct'].map((channel) => ({
  channel,
  value: orders.filter((order) => order.channel === channel).reduce((sum, order) => sum + order.total, 0),
}))
export const productTotals = products.map((product) => ({
  product,
  value: orders.flatMap((order) => order.items).filter((item) => item.product_id === product.id).reduce((sum, item) => sum + item.revenue, 0),
}))

// Mock ETL output: reports read these warehouse-style rows rather than operational objects.
export const warehouse = {
  Dim_Organization: [organization],
  Dim_Product: products.map(({ id, organization_id, name, origin, roast }) => ({ product_key: id, organization_id, name, origin, roast_level: roast })),
  Dim_Customer: customers.map(({ id, organization_id, name }) => ({ customer_key: id, organization_id, name })),
  Dim_Channel: ['Direct', 'Subscription', 'Wholesale'].map((name, index) => ({ channel_key: index + 1, organization_id: 1, name })),
  Dim_Supplier: suppliers,
  Dim_Date: [...new Set(orders.map((order) => order.date))].map((date) => ({ date_key: date.replaceAll('-', ''), organization_id: 1, date })),
  Fact_Sales: orders.flatMap((order) => order.items.map((item) => ({ organization_id: 1, order_id: order.id, date_key: order.date.replaceAll('-', ''), product_key: item.product_id, customer_key: order.customer_id, channel_key: ['Direct', 'Subscription', 'Wholesale'].indexOf(order.channel) + 1, org_key: 1, quantity: item.quantity, revenue: item.revenue, discount: order.channel === 'Subscription' ? item.revenue * 0.15 : 0 }))),
  Fact_Inventory: inventoryBatches.map((batch) => ({ organization_id: 1, date_key: '20260818', product_key: batch.product_id, org_key: 1, stock_on_hand: batch.stock, units_received: batch.unitsReceived, units_sold: batch.unitsSold })),
  Fact_Subscriptions: subscriptions.map((item) => ({ ...item, date_key: '20260801', customer_key: item.customer_id, product_key: item.product_id, org_key: 1 })),
}

export const operationalData = {
  Organization: [organization],
  User: [{ id: 1, organization_id: 1, name: 'Alex Rivera', role: 'Organization Admin' }],
  Customer: customers,
  Product: products,
  ProductSize: products.flatMap((product) => Object.entries(product.prices).map(([size, price], index) => ({ id: product.id * 10 + index, organization_id: 1, product_id: product.id, size, price }))),
  Supplier: suppliers,
  InventoryBatch: inventoryBatches,
  Order: orders,
  OrderItem: orders.flatMap((order) => order.items.map((item, index) => ({ id: `${order.id}-${index + 1}`, order_id: order.id, ...item }))),
  Payment: orders.map((order) => ({ id: `PAY-${order.id}`, organization_id: 1, order_id: order.id, amount: order.total, status: 'Paid' })),
  Delivery: orders.map((order) => ({ id: `DEL-${order.id}`, organization_id: 1, order_id: order.id, status: order.status })),
  Subscription: subscriptions,
  Review: products.map((product) => ({ id: product.id, organization_id: 1, product_id: product.id, rating: product.rating })),
  Address: customers.map((customer) => ({ id: customer.id, organization_id: 1, customer_id: customer.id, label: 'Primary' })),
}

export const peso = (value: number) => `₱${value.toLocaleString('en-PH')}`
