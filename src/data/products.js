import batteryImg from '../assets/images/product-battery.svg'
import phoneImg from '../assets/images/product-phone.svg'

const baseTitle =
  '6200mAh Replacement Battery for AGM Glory G1, Glory G1 Pro SE, Glory Pro'

const detailTitle =
  'Replacement Battery for Xiaomi BP4U, Mi 15, 24129PN74G, 24129PN74I, 24129PN74C, Li-Polymer 5200mAh'

export const productCatalog = [
  {
    id: 1,
    sku: 'CS-AGL100SL',
    title: baseTitle,
    price: 39.99,
    status: 'inStock',
    imageType: 'battery',
    category: 'Communications',
    subCategory: 'Mobile, smart Phone',
    images: [batteryImg, phoneImg, batteryImg, phoneImg],
    warranty: '12个月质保',
    specs: {
      capacity: '6200 mAh / 23.56 Wh',
      voltage: '3.8 V',
      type: 'Li-Polymer',
      color: 'Black',
      ean: '4894128226994',
      weight: '120 g / 4.23 oz',
      region: 'Worldwide',
      remark: 'MOQ: 50pcs',
    },
    description: '24129PN74C  24129PN74G  24129PN74I  Mi 15',
    partNumbers: [{ model: 'BP4U', partNo: '1' }],
  },
  {
    id: 2,
    sku: 'CS-IPH140SL',
    title: detailTitle,
    price: 39.99,
    status: 'inStock',
    imageType: 'phone',
    category: 'Communications',
    subCategory: 'Mobile, SmartPhone',
    images: [phoneImg, batteryImg, phoneImg, batteryImg],
    warranty: '12个月质保',
    specs: {
      capacity: '6200 mAh / 23.56 Wh',
      voltage: '3.8 V',
      type: 'Li-Polymer',
      color: 'Black',
      ean: '4894128226994',
      weight: '120 g / 4.23 oz',
      region: 'Worldwide',
      remark: 'MOQ: 50pcs',
    },
    description: '24129PN74C  24129PN74G  24129PN74I  Mi 15',
    partNumbers: [{ model: 'BP4U', partNo: '1' }],
  },
  {
    id: 3,
    sku: 'CS-DGN300SL',
    title: 'dual charger for Insta360 X4 Air',
    price: 39.99,
    status: 'inStock',
    imageType: 'battery',
    category: 'Communications',
    subCategory: 'Mobile, smart Phone',
    images: [batteryImg, phoneImg],
    warranty: '12个月质保',
    specs: {
      capacity: 'N/A',
      voltage: '5 V',
      type: 'Charger',
      color: 'Black',
      ean: '4894128226995',
      weight: '80 g',
      region: 'Worldwide',
      remark: '',
    },
    description: 'Dual charger compatible with Insta360 X4 Air.',
    partNumbers: [],
  },
]

function cloneProduct(p, overrides = {}) {
  return { ...p, ...overrides }
}

export const products = [
  ...productCatalog,
  ...Array.from({ length: 17 }, (_, i) => {
    const base = productCatalog[i % 3]
    return cloneProduct(base, {
      id: i + 4,
      status: i < 10 ? 'inStock' : i < 15 ? 'outOfStock' : 'discontinued',
      imageType: i % 2 === 0 ? 'battery' : 'phone',
    })
  }),
]

export function getProductById(id) {
  return products.find((p) => p.id === Number(id))
}

export function getRelatedProducts(id, limit = 4) {
  return products.filter((p) => p.id !== Number(id) && p.status === 'inStock').slice(0, limit)
}
