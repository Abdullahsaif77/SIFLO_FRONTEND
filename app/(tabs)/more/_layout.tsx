import React from 'react'
import { Stack } from 'expo-router'

export default function MoreLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="/Products" />
      <Stack.Screen name="/inventory" />
      <Stack.Screen name="/customers" />
    </Stack>
  )
}
