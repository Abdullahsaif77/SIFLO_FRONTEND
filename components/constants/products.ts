export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export type Product = {
  id: string
  name: string
  sku: string
  category: string
  brand: string
  price: number
  cost: number
  stock: number
  minStock: number
  unit: string
  description?: string
  imageColor: string
}

export const CATEGORIES = [
  'Beverages',
  'Snacks',
  'Dairy',
  'Bakery',
  'Household',
  'Personal Care',
] as const

export const BRANDS = ['Coca-Cola', 'Pepsi', 'Nestlé', 'FreshFoods', 'Local', 'Generic'] as const

export const UNITS = ['pcs', 'kg', 'g', 'L', 'ml', 'pack', 'box'] as const

export const PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Coca-Cola 500ml',
    sku: 'BEV-CC-500',
    category: 'Beverages',
    brand: 'Coca-Cola',
    price: 2.5,
    cost: 1.8,
    stock: 3,
    minStock: 12,
    unit: 'pcs',
    description: 'Chilled Coca-Cola bottle, 500ml.',
    imageColor: '#EF4444',
  },
  {
    id: 'p2',
    name: 'Bread Loaf',
    sku: 'BAK-BR-01',
    category: 'Bakery',
    brand: 'Local',
    price: 1.2,
    cost: 0.7,
    stock: 5,
    minStock: 20,
    unit: 'pcs',
    description: 'Fresh white bread loaf, 400g.',
    imageColor: '#F59E0B',
  },
  {
    id: 'p3',
    name: 'Milk 1L',
    sku: 'DRY-MK-1L',
    category: 'Dairy',
    brand: 'Nestlé',
    price: 3.5,
    cost: 2.4,
    stock: 8,
    minStock: 15,
    unit: 'pcs',
    description: 'Full cream milk, 1L tetra pack.',
    imageColor: '#3B82F6',
  },
  {
    id: 'p4',
    name: 'Lays Chips Salted',
    sku: 'SNK-LY-SL',
    category: 'Snacks',
    brand: 'Pepsi',
    price: 2,
    cost: 1.2,
    stock: 45,
    minStock: 15,
    unit: 'pack',
    description: 'Classic salted potato chips, 90g.',
    imageColor: '#10B981',
  },
  {
    id: 'p5',
    name: 'Dish Soap 750ml',
    sku: 'HH-DS-750',
    category: 'Household',
    brand: 'Generic',
    price: 4.5,
    cost: 3,
    stock: 0,
    minStock: 10,
    unit: 'pcs',
    description: 'Lemon-scented liquid dish soap.',
    imageColor: '#8B5CF6',
  },
  {
    id: 'p6',
    name: 'Toothpaste 100g',
    sku: 'PC-TP-100',
    category: 'Personal Care',
    brand: 'Nestlé',
    price: 3.2,
    cost: 2,
    stock: 22,
    minStock: 10,
    unit: 'pcs',
    description: 'Fluoride toothpaste, mint flavor.',
    imageColor: '#06B6D4',
  },
]

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function getStockStatus(product: Product): StockStatus {
  if (product.stock === 0) return 'out_of_stock'
  if (product.stock <= product.minStock) return 'low_stock'
  return 'in_stock'
}

export function stockLabel(status: StockStatus): string {
  switch (status) {
    case 'in_stock':
      return 'In Stock'
    case 'low_stock':
      return 'Low Stock'
    case 'out_of_stock':
      return 'Out of Stock'
  }
}
