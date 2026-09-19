import React, { useEffect, useState } from 'react'
import {
  StyleSheet,
  View,
  Text,
  Image,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
} from 'react-native'

const { width } = Dimensions.get('window')
const Siflo = require('../assets/siflo.png')

export const SplashScreen = ({ onFinishLoading }) => {
  const [progressAnim] = useState(() => new Animated.Value(0))
  const [fadeAnim] = useState(() => new Animated.Value(1))
  const [loadingText, setLoadingText] = useState('Initializing POS System...')

  useEffect(() => {
    const textTimer1 = setTimeout(() => {
      setLoadingText('Loading Inventory & Catalog...')
    }, 1000)

    const textTimer2 = setTimeout(() => {
      setLoadingText('Connecting to Siflo Engine...')
    }, 2000)

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start(() => {
      // Do NOT fade out or unmount — just notify parent
      if (onFinishLoading) {
        onFinishLoading()
      }
    })

    return () => {
      clearTimeout(textTimer1)
      clearTimeout(textTimer2)
    }
  }, [progressAnim, onFinishLoading])

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 280], // slightly wider bar to match bigger logo
  })

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Bigger Logo */}
        <View style={styles.logoContainer}>
          <Image source={Siflo} style={styles.logo} resizeMode="contain" />
        </View>

        {/* Loading Progress */}
        <View style={styles.loaderContainer}>
          <View style={styles.progressBarBackground}>
            <Animated.View style={[styles.progressBarFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.loadingText}>{loadingText}</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.versionText}>v1.0.0 • Siflo POS System</Text>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoContainer: {
    marginBottom: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: width * 2, // ⚠️ 2x screen width — double-check this is intentional
    height: 300,
  },
  loaderContainer: {
    alignItems: 'center',
    width: '100%',
  },
  progressBarBackground: {
    width: 280,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
    letterSpacing: 0.2,
  },
  footer: {
    paddingBottom: 24,
  },
  versionText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontWeight: '400',
  },
})

export default SplashScreen
