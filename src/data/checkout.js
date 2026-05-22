export const checkoutDemoItems = [
  {
    id: 'c1',
    name: 'iPhone 14 Pro Battery',
    sku: 'CS-IPH140SL',
    price: 26.66,
    quantity: 1,
    imageType: 'battery',
  },
  {
    id: 'c2',
    name: 'iPhone 15 Pro Battery',
    sku: 'CS-IPH140SH',
    price: 26.66,
    quantity: 1,
    imageType: 'phone',
  },
  {
    id: 'c3',
    name: 'iPhone 16 Pro Battery',
    sku: 'CS-IPH140SY',
    price: 26.66,
    quantity: 1,
    imageType: 'battery',
  },
]

export const savedAddresses = [
  {
    id: 'a1',
    name: 'Jenny Carter',
    line: '1234 Apple St, Apt 5',
    city: 'Los Angeles, CA 90001',
    country: 'USA',
    isDefault: true,
  },
  {
    id: 'a2',
    name: 'Jeo Carter',
    line: '1234 Apple St, Apt 5',
    city: 'Los Angeles, CA 90001',
    country: 'USA',
    isDefault: false,
  },
]

export const shippingMethods = [
  { id: 'standard', label: '标准配送 (5-7 个工作日)', price: 0, note: 'Free' },
  { id: 'ups', label: 'UPS (2-3 个工作日)', price: 5.0, note: '$5.00' },
  { id: 'th', label: 'TH (2-3 个工作日)', price: 50.0, note: '+$50.00' },
  { id: 'zt', label: 'ZT(2-3 个工作日)', price: 50.0, note: '+$50.00' },
]

export const savedPaymentMethods = [
  { id: 'p1', label: 'Visa •••• 1234', detail: 'Exp 08/28', isDefault: true },
  { id: 'p2', label: 'Visa 1234 xxxx 5678', detail: 'Exp 09/21', isDefault: false },
]
