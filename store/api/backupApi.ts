// store/api/backupApi.ts
import { apiSlice } from './apiSlice'
import { API_BASE } from '../config'

// ================================================================
// TYPES
// ================================================================
export type BackupLogType = 'export' | 'import'
export type BackupLogStatus = 'in_progress' | 'success' | 'failed'
export type BackupLogMode = 'merge' | 'replace'

export type BackupLogSummaryEntry = {
  inserted?: number
  skipped?: number
  failed?: number
  error?: string
}

export type BackupLog = {
  _id: string
  type: BackupLogType
  mode: BackupLogMode
  status: BackupLogStatus
  owner: string
  performedBy?: string | { _id: string; username?: string; email?: string }
  filename?: string
  sizeBytes?: number
  counts?: Record<string, number>
  summary?: Record<string, BackupLogSummaryEntry>
  errorMessage?: string
  createdAt: string
  updatedAt?: string
}

export type BackupLogsParams = {
  type?: BackupLogType
  status?: BackupLogStatus
  page?: number
  limit?: number
}

export type BackupLogsResponse = {
  total: number
  page: number
  limit: number
  totalPages: number
  count: number
  logs: BackupLog[]
}

export type DataSummaryResponse = {
  counts: Record<string, number>
  total: number
}

export type ImportSummaryResponse = {
  message: string
  summary: Record<string, BackupLogSummaryEntry>
  totalStats: {
    inserted: number
    skipped: number
    failed: number
  }
}

// ================================================================
// ENDPOINT URLS — single source of truth
// ================================================================
export const BACKUP_URLS = {
  export: `${API_BASE}/export`,
  import: '/import',
  summary: '/summary',
  logs: '/logs',
  log: (id: string) => `/logs/${id}`,
}

// ================================================================
// API SLICE EXTENSION
// ================================================================
export const backupApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /backup/summary
    getDataSummary: build.query<DataSummaryResponse, void>({
      query: () => ({
        url: BACKUP_URLS.summary,
        method: 'GET',
      }),
      providesTags: ['Backup'],
    }),

    // GET /backup/logs
    getBackupLogs: build.query<BackupLogsResponse, BackupLogsParams | void>({
      query: (params) => ({
        url: BACKUP_URLS.logs,
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: (result) =>
        result?.logs
          ? [
              ...result.logs.map((l) => ({
                type: 'BackupLog' as const,
                id: l._id,
              })),
              { type: 'BackupLog' as const, id: 'LIST' },
            ]
          : [{ type: 'BackupLog' as const, id: 'LIST' }],
    }),

    // GET /backup/logs/:id
    getBackupLog: build.query<{ log: BackupLog }, string>({
      query: (id) => ({
        url: BACKUP_URLS.log(id),
        method: 'GET',
      }),
      providesTags: (_res, _err, id) => [{ type: 'BackupLog' as const, id: String(id) }],
    }),

    // POST /backup/import
    importBackup: build.mutation<ImportSummaryResponse, { file: FormData } | { data: any }>({
      query: (arg) => {
        if ((arg as any).file instanceof FormData) {
          return {
            url: BACKUP_URLS.import,
            method: 'POST',
            body: (arg as any).file,
            formData: true,
          }
        }
        return {
          url: BACKUP_URLS.import,
          method: 'POST',
          body: arg,
        }
      },
      invalidatesTags: [{ type: 'BackupLog' as const, id: 'LIST' }, 'Backup'],
    }),
  }),
})

// ================================================================
// EXPORT — plain fetch (returns binary/blob, not JSON to render)
// ================================================================
/**
 * Fetches the backup export as a raw ArrayBuffer.
 *
 * We do NOT use RTK Query for this because RTK Query's fetchBaseQuery
 * parses the response as JSON by default, and we want the raw bytes
 * so we can write them to disk via FileSystem.
 */
export async function fetchBackupExport(token: string): Promise<ArrayBuffer> {
  const url = BACKUP_URLS.export
  console.log('[Backup] Export URL:', url)

  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    let msg = `HTTP ${response.status}`
    try {
      const text = await response.text()
      const parsed = JSON.parse(text)
      if (parsed?.message) msg = parsed.message
    } catch {}
    throw new Error(msg)
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    const peek = await response.text()
    throw new Error(`Server did not return JSON (got "${contentType}"): ${peek.slice(0, 120)}`)
  }

  return response.arrayBuffer()
}

// ================================================================
// HOOKS
// ================================================================
export const {
  useGetDataSummaryQuery,
  useGetBackupLogsQuery,
  useGetBackupLogQuery,
  useImportBackupMutation,
} = backupApi
