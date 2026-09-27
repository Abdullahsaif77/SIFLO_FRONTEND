// screens/BackupScreen.tsx
import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as SecureStore from 'expo-secure-store'
import * as DocumentPicker from 'expo-document-picker'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Sharing from 'expo-sharing'
import * as FileSystem from 'expo-file-system/legacy'

import { API_BASE, SAF_DIR_KEY, TOKEN_KEY } from '../../../../store/config'

import {
  useGetDataSummaryQuery,
  useGetBackupLogsQuery,
  fetchBackupExport,
  type BackupLog,
} from '../../../../store/api/backupApi'

const T = {
  bg: '#FAFAF7',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F2ED',

  text: '#1F2937',
  textSoft: '#4B5563',
  textMuted: '#9CA3AF',
  textFaint: '#D1D5DB',

  accent: '#F97316',
  accentSoft: '#FFF7ED',
  accentBorder: '#FED7AA',

  success: '#059669',
  successSoft: '#ECFDF5',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',

  primary: '#0EA5E9',
  primarySoft: '#F0F9FF',
  primaryBorder: '#BAE6FD',

  border: '#F0EFEA',
  borderStrong: '#E5E7EB',

  shadow: '#000',
}

function formatBytes(n?: number): string {
  const v = Number(n || 0)
  if (v >= 1_048_576) return `${(v / 1_048_576).toFixed(1)} MB`
  if (v >= 1_024) return `${(v / 1_024).toFixed(1)} KB`
  return `${v} B`
}

function formatDate(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(d?: string | null) {
  if (!d) return ''
  return new Date(d).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const len = bytes.length
  let output = ''
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i]
    const b2 = i + 1 < len ? bytes[i + 1] : NaN
    const b3 = i + 2 < len ? bytes[i + 2] : NaN
    const enc1 = b1 >> 2
    const enc2 = ((b1 & 3) << 4) | (isNaN(b2) ? 0 : b2 >> 4)
    const enc3 = isNaN(b2) ? 64 : ((b2 & 15) << 2) | (isNaN(b3) ? 0 : b3 >> 6)
    const enc4 = isNaN(b3) ? 64 : b3 & 63
    output += chars.charAt(enc1) + chars.charAt(enc2) + chars.charAt(enc3) + chars.charAt(enc4)
  }
  return output
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  color: string
}) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: T.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: T.border,
        padding: 14,
        shadowColor: T.shadow,
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: `${color}15`,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 10,
        }}
      >
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text
        style={{
          fontSize: 10,
          fontWeight: '800',
          color: T.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.6,
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
      <Text
        style={{ fontSize: 20, fontWeight: '800', color: T.text, marginTop: 2 }}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  )
}

function ActionButton({
  icon,
  title,
  subtitle,
  color,
  bg,
  border,
  onPress,
  loading,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle: string
  color: string
  bg: string
  border: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      disabled={disabled || loading}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
        borderRadius: 18,
        padding: 16,
        marginBottom: 12,
        opacity: disabled || loading ? 0.6 : 1,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: `${color}15`,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 14,
        }}
      >
        {loading ? (
          <ActivityIndicator color={color} />
        ) : (
          <Ionicons name={icon} size={20} color={color} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: T.text }}>{title}</Text>
        <Text style={{ fontSize: 11.5, color: T.textSoft, marginTop: 2 }}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={T.textMuted} />
    </TouchableOpacity>
  )
}

function LogRow({ log, onPress }: { log: BackupLog; onPress: () => void }) {
  const isExport = log.type === 'export'
  const color = isExport ? T.success : T.primary
  const bg = isExport ? T.successSoft : T.primarySoft
  const border = isExport ? '#A7F3D0' : T.primaryBorder

  const statusColor =
    log.status === 'success' ? T.success : log.status === 'failed' ? T.danger : T.warning
  const statusBg =
    log.status === 'success'
      ? T.successSoft
      : log.status === 'failed'
        ? T.dangerSoft
        : T.warningSoft

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: T.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: T.border,
        padding: 14,
        marginBottom: 10,
        shadowColor: T.shadow,
        shadowOpacity: 0.03,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: border,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}
      >
        <Ionicons
          name={isExport ? 'cloud-upload-outline' : 'cloud-download-outline'}
          size={18}
          color={color}
        />
      </View>
      <View style={{ flex: 1, marginRight: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: T.text }}>
            {isExport ? 'Export' : 'Import'}
          </Text>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: statusBg,
            }}
          >
            <Text
              style={{
                fontSize: 9.5,
                fontWeight: '800',
                color: statusColor,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {log.status}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 11, color: T.textMuted, marginTop: 3 }} numberOfLines={1}>
          {formatDate(log.createdAt)} · {formatTime(log.createdAt)}
          {log.filename ? ` · ${log.filename}` : ''}
        </Text>
      </View>
      {log.sizeBytes ? (
        <Text style={{ fontSize: 11, fontWeight: '700', color: T.textSoft }}>
          {formatBytes(log.sizeBytes)}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={16} color={T.textFaint} style={{ marginLeft: 8 }} />
    </TouchableOpacity>
  )
}

function LogDetailSheet({ log, onClose }: { log: BackupLog | null; onClose: () => void }) {
  if (!log) return null

  const rows: { label: string; value: string }[] = [
    { label: 'Type', value: log.type === 'export' ? 'Export' : 'Import' },
    { label: 'Mode', value: log.mode },
    { label: 'Status', value: log.status },
    { label: 'Date', value: `${formatDate(log.createdAt)} · ${formatTime(log.createdAt)}` },
  ]
  if (log.filename) rows.push({ label: 'Filename', value: log.filename })
  if (log.sizeBytes) rows.push({ label: 'Size', value: formatBytes(log.sizeBytes) })
  if (log.errorMessage) rows.push({ label: 'Error', value: log.errorMessage })

  const counts = log.counts || {}
  const summary = log.summary || {}

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
      }}
    >
      <TouchableOpacity onPress={onClose} style={{ flex: 1 }} activeOpacity={1} />
      <View
        style={{
          backgroundColor: T.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          maxHeight: '80%',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: T.textFaint }} />
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: T.border,
          }}
        >
          <TouchableOpacity
            onPress={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: T.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="close" size={18} color={T.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 16, fontWeight: '800', color: T.text }}>Backup Log</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
          {rows.map((r, i) => (
            <View
              key={i}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: T.border,
              }}
            >
              <Text style={{ fontSize: 12.5, color: T.textSoft, flex: 1, marginRight: 12 }}>
                {r.label}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: r.label === 'Error' ? T.danger : T.text,
                  flex: 1,
                  textAlign: 'right',
                }}
              >
                {r.value}
              </Text>
            </View>
          ))}

          {Object.keys(summary).length > 0 && (
            <>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: T.textSoft,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  marginTop: 20,
                  marginBottom: 8,
                }}
              >
                Per-Collection Summary
              </Text>
              {Object.entries(summary).map(([name, s]) => (
                <View
                  key={name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: T.border,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: T.text }}>{name}</Text>
                  <Text style={{ fontSize: 11.5, color: T.textSoft }}>
                    {s.error
                      ? `error: ${s.error}`
                      : `+${s.inserted ?? 0} · skip ${s.skipped ?? 0} · fail ${s.failed ?? 0}`}
                  </Text>
                </View>
              ))}
            </>
          )}

          {Object.keys(counts).length > 0 && (
            <>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: T.textSoft,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  marginTop: 20,
                  marginBottom: 8,
                }}
              >
                Counts
              </Text>
              {Object.entries(counts).map(([name, v]) => (
                <View
                  key={name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: T.border,
                  }}
                >
                  <Text style={{ fontSize: 13, color: T.textSoft }}>{name}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: T.text }}>{v}</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    </View>
  )
}

export default function BackupScreen() {
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [selectedLog, setSelectedLog] = useState<BackupLog | null>(null)

  const {
    data: summaryData,
    isLoading: loadingSummary,
    isFetching: fetchingSummary,
    refetch: refetchSummary,
  } = useGetDataSummaryQuery()

  const {
    data: logsData,
    isLoading: loadingLogs,
    isFetching: fetchingLogs,
    refetch: refetchLogs,
  } = useGetBackupLogsQuery({ limit: 30 })

  const summary = summaryData
  const logs = logsData?.logs || []

  const totalDocs = summary?.total || 0

  const collectionCount = useMemo(
    () => (summary?.counts ? Object.keys(summary.counts).length : 0),
    [summary]
  )

  const handleRefresh = () => {
    refetchSummary()
    refetchLogs()
  }

  const getAndroidSafDirectory = async (): Promise<string | null> => {
    const saved = await AsyncStorage.getItem(SAF_DIR_KEY)
    if (saved) {
      try {
        await FileSystem.StorageAccessFramework.readDirectoryAsync(saved)
        return saved
      } catch {
        await AsyncStorage.removeItem(SAF_DIR_KEY)
      }
    }
    const perms = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync()
    if (!perms.granted) return null
    await AsyncStorage.setItem(SAF_DIR_KEY, perms.directoryUri)
    return perms.directoryUri
  }

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY)
      if (!token) {
        Alert.alert('Auth Error', 'Please login again.')
        return
      }

      const arrayBuffer = await fetchBackupExport(token)
      const fileName = `siflo-backup-${new Date().toISOString().split('T')[0]}.json`

      if (Platform.OS === 'android') {
        const directoryUri = await getAndroidSafDirectory()
        if (!directoryUri) {
          Alert.alert(
            'Permission Required',
            'Choose a folder (e.g. Downloads) to save the backup file.'
          )
          return
        }
        const base64 = arrayBufferToBase64(arrayBuffer)
        const createdUri = await FileSystem.StorageAccessFramework.createFileAsync(
          directoryUri,
          fileName,
          'application/json'
        )
        await FileSystem.writeAsStringAsync(createdUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        })
        Alert.alert(
          'Backup Saved',
          `Saved as:\n\n${fileName}\n\nOpen "Files" or "Downloads" to view it.`,
          [{ text: 'OK' }]
        )
        return
      }

      const base64 = arrayBufferToBase64(arrayBuffer)
      const destUri = `${FileSystem.documentDirectory}${fileName}`
      await FileSystem.writeAsStringAsync(destUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(destUri, {
          mimeType: 'application/json',
          dialogTitle: 'Save Backup',
          UTI: 'public.json',
        })
      } else {
        Alert.alert('Backup Saved', `Saved as:\n\n${fileName}\n\nLocation:\n${destUri}`, [
          { text: 'OK' },
        ])
      }
    } catch (err: any) {
      console.error('[Backup] Export failed:', err)
      Alert.alert('Export Failed', err?.message || 'Something went wrong.')
    } finally {
      setExporting(false)
    }
  }

  const handleImport = async () => {
    if (importing) return
    try {
      const pick = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
        multiple: false,
      })

      if (pick.canceled || !pick.assets?.length) return

      const asset = pick.assets[0]

      Alert.alert(
        'Restore Backup',
        `Import "${asset.name}"?\n\nExisting records will be merged. Duplicates are skipped.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Import',
            style: 'default',
            onPress: async () => {
              setImporting(true)
              try {
                const token = await SecureStore.getItemAsync(TOKEN_KEY)
                if (!token) {
                  Alert.alert('Auth Error', 'Please login again.')
                  return
                }

                const url = `${API_BASE}/backup/import`

                const fileResponse = await fetch(asset.uri)
                const blob = await fileResponse.blob()

                const form = new FormData()
                form.append('file', blob, asset.name || 'backup.json')

                const response = await fetch(url, {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                  body: form,
                })

                const json = await response.json()

                if (!response.ok) {
                  throw new Error(json?.message || `HTTP ${response.status}`)
                }

                Alert.alert(
                  'Import Complete',
                  `Inserted: ${json.totalStats.inserted}\nSkipped: ${json.totalStats.skipped}\nFailed: ${json.totalStats.failed}`,
                  [{ text: 'OK' }]
                )

                refetchSummary()
                refetchLogs()
              } catch (err: any) {
                console.error('[Backup] Import failed:', err)
                Alert.alert('Import Failed', err?.message || 'Something went wrong.')
              } finally {
                setImporting(false)
              }
            },
          },
        ]
      )
    } catch (err: any) {
      console.error('[Backup] DocumentPicker error:', err)
      Alert.alert('Error', 'Could not open file picker.')
    }
  }

  const refreshing = fetchingSummary || fetchingLogs

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={T.primary} />
        }
      >
        <View
          style={{
            backgroundColor: T.surface,
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: T.border,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: '800',
                  color: T.text,
                  letterSpacing: -0.3,
                }}
              >
                Backup & Restore
              </Text>
              <Text style={{ fontSize: 12, color: T.textMuted, marginTop: 3 }}>
                Export your data · Restore from a backup file
              </Text>
            </View>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: T.primarySoft,
                borderWidth: 1,
                borderColor: T.primaryBorder,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="cloud-outline" size={20} color={T.primary} />
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
          <Text
            style={{
              fontSize: 11,
              fontWeight: '800',
              color: T.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
              marginBottom: 10,
            }}
          >
            Data Summary
          </Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatCard
              icon="albums-outline"
              label="Collections"
              value={String(collectionCount)}
              color={T.primary}
            />
            <StatCard
              icon="document-text-outline"
              label="Total Records"
              value={totalDocs >= 1000 ? `${(totalDocs / 1000).toFixed(1)}K` : String(totalDocs)}
              color={T.accent}
            />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 22 }}>
          <Text
            style={{
              fontSize: 11,
              fontWeight: '800',
              color: T.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
              marginBottom: 10,
            }}
          >
            Actions
          </Text>

          <ActionButton
            icon="cloud-upload-outline"
            title="Export Backup"
            subtitle={`Download all ${totalDocs} records as a .json file`}
            color={T.success}
            bg={T.surface}
            border={T.border}
            onPress={handleExport}
            loading={exporting}
            disabled={totalDocs === 0}
          />

          <ActionButton
            icon="cloud-download-outline"
            title="Import Backup"
            subtitle="Select a .json backup file to restore"
            color={T.primary}
            bg={T.surface}
            border={T.border}
            onPress={handleImport}
            loading={importing}
          />
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 22 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: T.textMuted,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
              }}
            >
              Recent Activity
            </Text>
            <Text style={{ fontSize: 11, color: T.textMuted }}>
              {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          {loadingLogs ? (
            <View
              style={{
                paddingVertical: 40,
                alignItems: 'center',
                backgroundColor: T.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: T.border,
              }}
            >
              <ActivityIndicator color={T.primary} />
            </View>
          ) : logs.length === 0 ? (
            <View
              style={{
                paddingVertical: 40,
                alignItems: 'center',
                backgroundColor: T.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: T.border,
              }}
            >
              <Ionicons name="time-outline" size={28} color={T.textMuted} />
              <Text style={{ fontSize: 13, color: T.textMuted, marginTop: 8 }}>
                No backup activity yet
              </Text>
            </View>
          ) : (
            logs.map((log) => (
              <LogRow key={log._id} log={log} onPress={() => setSelectedLog(log)} />
            ))
          )}
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 22 }}>
          <View
            style={{
              backgroundColor: T.accentSoft,
              borderWidth: 1,
              borderColor: T.accentBorder,
              borderRadius: 16,
              padding: 14,
              flexDirection: 'row',
              gap: 10,
            }}
          >
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={T.accent}
              style={{ marginTop: 1 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#9A3412' }}>
                About backups
              </Text>
              <Text
                style={{
                  fontSize: 11.5,
                  color: '#9A3412',
                  marginTop: 4,
                  lineHeight: 17,
                }}
              >
                Backups contain only your data. On restore, records are merged and duplicates are
                skipped. Nothing existing is deleted.
              </Text>
            </View>
          </View>
        </View>

        {summary?.counts && Object.keys(summary.counts).length > 0 ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 22 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: T.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}
              >
                Collections Breakdown
              </Text>
              <Text style={{ fontSize: 11, color: T.textMuted }}>
                {collectionCount} {collectionCount === 1 ? 'collection' : 'collections'}
              </Text>
            </View>

            {loadingSummary ? (
              <View
                style={{
                  paddingVertical: 40,
                  alignItems: 'center',
                  backgroundColor: T.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: T.border,
                }}
              >
                <ActivityIndicator color={T.primary} />
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: T.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: T.border,
                  paddingHorizontal: 14,
                  paddingVertical: 4,
                }}
              >
                {Object.entries(summary.counts).map(([name, count], i, arr) => (
                  <View
                    key={name}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      borderBottomWidth: i === arr.length - 1 ? 0 : 1,
                      borderBottomColor: T.border,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: count > 0 ? T.success : T.textFaint,
                          marginRight: 10,
                        }}
                      />
                      <Text style={{ fontSize: 13, color: T.textSoft, flex: 1 }} numberOfLines={1}>
                        {name}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: count > 0 ? T.text : T.textMuted,
                      }}
                    >
                      {count}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      <LogDetailSheet log={selectedLog} onClose={() => setSelectedLog(null)} />
    </SafeAreaView>
  )
}
