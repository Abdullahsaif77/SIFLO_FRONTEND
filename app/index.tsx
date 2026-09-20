import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { SplashScreen } from './SplashScreen'

export default function Index() {
  const [status, setStatus] = useState<'checking' | 'loggedIn'>('checking')

  useEffect(() => {
    const decide = async () => {
      const token = await SecureStore.getItemAsync('token')
      console.log('[index] token =', token)

      if (!token) {
        console.log('[index] no token → redirecting to /welcome')
        router.replace('/welcome')
        return
      }

      console.log('[index] token found → showing splash')
      setStatus('loggedIn')
    }

    decide()
  }, [])

  // While checking token, render nothing
  if (status === 'checking') return null

  // Token exists → show splash, then go to main app
  return (
    <SplashScreen
      onFinishLoading={() => router.replace('/(tabs)/index')} // 👈 your main route
    />
  )
}
