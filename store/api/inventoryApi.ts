import { apiSlice } from './apiSlice'

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export type MovementType = 'sale' | 'purchase' | 'adjustment' | 'return' | 'damage' | 'transfer'

export type InventoryProduct = {
  _id: string
  name: string
  sku: string
  category?: string
  brand?: string
  sellingPrice: number
  purchasePrice: number
  status?: string
}

export type InventoryItem = {
  _id: string
  product: InventoryProduct
  currentStock: number
  minimumStockLevel: number
  costPrice: number
  stockStatus: StockStatus
  location?: string
  lastMovementAt?: string
  updatedAt: string
  createdAt?: string
}

export type StockMovement = {
  _id: string
  product: string
  type: MovementType
  quantity: number
  previousStock: number
  newStock: number
  reason: string
  performedBy?: { username: string; email: string } | string
  location?: string
  createdAt: string
  updatedAt?: string
}

export type GetInventoryArgs = {
  search?: string
  status?: StockStatus
  page?: number
  limit?: number
}

export type GetInventoryResponse = {
  message: string
  total: number
  page: number
  limit: number
  totalPages: number
  count: number
  inventories: InventoryItem[]
}

export type GetLowStockResponse = {
  message: string
  count: number
  inventories: InventoryItem[]
}

export type GetOutOfStockResponse = {
  message: string
  count: number
  inventories: InventoryItem[]
}

export type GetTotalQuantityResponse = {
  totalQuantity: number
}

export type GetValuationResponse = {
  totalValue: number
  totalItems: number
}

export type GetInventoryByProductResponse = {
  inventory: InventoryItem
}

export type GetStockHistoryArgs = {
  productId: string
  type?: MovementType
  page?: number
  limit?: number
}

export type GetStockHistoryResponse = {
  message: string
  total: number
  page: number
  limit: number
  totalPages: number
  count: number
  movements: StockMovement[]
}

export type AdjustStockArgs = {
  product: string
  newStock: number
  reason?: string
}

export type AdjustStockResponse = {
  message: string
  previousStock: number
  newStock: number
  inventory: InventoryItem
}

export const inventoryApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getInventory: builder.query<GetInventoryResponse, GetInventoryArgs | void>({
      query: (args) => {
        const params = new URLSearchParams()
        if (args?.search) params.set('search', args.search)
        if (args?.status) params.set('status', args.status)
        if (args?.page) params.set('page', String(args.page))
        if (args?.limit) params.set('limit', String(args.limit))
        const qs = params.toString()
        return `/get-inventory${qs ? `?${qs}` : ''}`
      },
    }),

    getLowStock: builder.query<GetLowStockResponse, void>({
      query: () => '/low-stock',
    }),

    getOutOfStock: builder.query<GetOutOfStockResponse, void>({
      query: () => '/out-of-stock',
    }),

    getTotalQuantity: builder.query<GetTotalQuantityResponse, void>({
      query: () => '/total-quantity',
    }),

    getInventoryValuation: builder.query<GetValuationResponse, void>({
      query: () => '/valuation',
    }),

    getInventoryByProduct: builder.query<GetInventoryByProductResponse, string>({
      query: (productId) => `/inventory/product/${productId}`,
    }),

    getStockHistory: builder.query<GetStockHistoryResponse, GetStockHistoryArgs>({
      query: ({ productId, type, page, limit }) => {
        const params = new URLSearchParams()
        if (type) params.set('type', type)
        if (page) params.set('page', String(page))
        if (limit) params.set('limit', String(limit))
        const qs = params.toString()
        return `/inventory/history/${productId}${qs ? `?${qs}` : ''}`
      },
    }),

    adjustStock: builder.mutation<AdjustStockResponse, AdjustStockArgs>({
      query: (body) => ({
        url: '/inventory/adjust',
        method: 'POST',
        body,
      }),
    }),
  }),
})

export const {
  useGetInventoryQuery,
  useGetLowStockQuery,
  useGetOutOfStockQuery,
  useGetTotalQuantityQuery,
  useGetInventoryValuationQuery,
  useGetInventoryByProductQuery,
  useGetStockHistoryQuery,
  useAdjustStockMutation,
} = inventoryApi
