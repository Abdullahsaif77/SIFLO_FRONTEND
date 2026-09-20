import { useEffect, useState } from 'react'
import { router } from 'expo-router'
import * as SecureStore from 'expo-secure-store'

export default function Index() {
  console.log('🔥 INDEX SCREEN RENDERED')
  useEffect(() => {
    const checkToken = async () => {
      const token = await SecureStore.getItemAsync('token')

      console.log('========================')
      console.log('TOKEN FROM SECURE STORE:', token)
      console.log('========================')

      if (token) {
        router.replace('/SplashScreen')
      } else {
        router.replace('/welcome')
      }
    }

    checkToken()
  }, [])

  return null
}
