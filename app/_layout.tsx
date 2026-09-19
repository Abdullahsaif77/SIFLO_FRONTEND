import { Provider } from 'react-redux'
import { store } from '../store/store'
import { Stack } from 'expo-router'
import '../global.css'

export default function RootLayout() {
  return (
    <Provider store={store}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="/" />
        <Stack.Screen name="welcome/index" />
        <Stack.Screen name="SplashScreen/index" />
        <Stack.Screen name="(auth)" />
      </Stack>
    </Provider>
  )
}
