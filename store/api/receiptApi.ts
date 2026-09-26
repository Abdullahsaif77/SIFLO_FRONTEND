import { apiSlice } from './apiSlice'

export const ReceiptApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /customer-payment/:ledgerId
    getCustomerPaymentReceipt: build.query({
      query: (ledgerId) => ({
        url: `/customer-payment/${ledgerId}`,
        method: 'GET',
      }),
    }),

    // GET /supplier-payment/:ledgerId
    getSupplierPaymentReceipt: build.query({
      query: (ledgerId) => ({
        url: `/supplier-payment/${ledgerId}`,
        method: 'GET',
      }),
    }),

    // GET /sale-refund/:returnId
    getSaleRefundReceipt: build.query({
      query: (returnId) => ({
        url: `/sale-refund/${returnId}`,
        method: 'GET',
      }),
    }),

    // GET /purchase-refund/:returnId
    getPurchaseRefundReceipt: build.query({
      query: (returnId) => ({
        url: `/purchase-refund/${returnId}`,
        method: 'GET',
      }),
    }),

    // GET /sale/:saleId
    getSaleInvoice: build.query({
      query: (saleId) => ({
        url: `/sale-invoice/${saleId}`,
        method: 'GET',
      }),
    }),

    // GET /purchase/:purchaseId
    getPurchaseInvoice: build.query({
      query: (purchaseId) => ({
        url: `/purchase/${purchaseId}`,
        method: 'GET',
      }),
    }),
  }),
})

export const {
  // Receipts
  useGetCustomerPaymentReceiptQuery,
  useGetSupplierPaymentReceiptQuery,
  useGetSaleRefundReceiptQuery,
  useGetPurchaseRefundReceiptQuery,

  // Invoices
  useGetSaleInvoiceQuery,
  useGetPurchaseInvoiceQuery,
} = ReceiptApi
