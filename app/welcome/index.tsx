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
  TouchableOpacity,
  Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

const { width, height } = Dimensions.get('window')
const Siflo = require('../../assets/siflo.png')

type WelcomeScreenProps = {
  onGetStarted?: () => void
  onSignIn?: () => void
}

const FEATURES = [
  {
    icon: 'flash-outline',
    title: 'Lightning-fast checkout',
    description: 'Ring up sales in seconds with a streamlined POS flow.',
  },
  {
    icon: 'cube-outline',
    title: 'Real-time inventory',
    description: 'Track stock levels across every product and location.',
  },
  {
    icon: 'bar-chart-outline',
    title: 'Sales insights',
    description: 'Understand performance with clear, live reporting.',
  },
] as const

export const WelcomeScreen = ({ onGetStarted, onSignIn }: WelcomeScreenProps) => {
  const [logoAnim] = useState(() => new Animated.Value(0))
  const [contentAnim] = useState(() => new Animated.Value(0))
  const [featuresAnim] = useState(() => new Animated.Value(0))
  const [actionsAnim] = useState(() => new Animated.Value(0))
  const [slideAnim] = useState(() => new Animated.Value(24))

  onGetStarted = () => {
    router.push('/(auth)/register')
  }

  onSignIn = () => {
    router.push('/(auth)/login')
  }

  useEffect(() => {
    Animated.stagger(140, [
      Animated.parallel([
        Animated.timing(logoAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(featuresAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(actionsAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start()
  }, [logoAnim, contentAnim, featuresAnim, actionsAnim, slideAnim])

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ===== HERO: Big Siflo Logo ===== */}
      <Animated.View
        style={[
          styles.heroSection,
          {
            opacity: logoAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Image source={Siflo} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      {/* ===== HEADLINE ===== */}
      <Animated.View style={[styles.headlineSection, { opacity: contentAnim }]}>
        <Text style={styles.eyebrow}>WELCOME</Text>
        <Text style={styles.title}>Set up your store in minutes</Text>
        <Text style={styles.subtitle}>
          Siflo gives you everything you need to sell, track, and grow — all in one place.
        </Text>
      </Animated.View>

      {/* ===== FEATURES ===== */}
      <Animated.View style={[styles.featuresSection, { opacity: featuresAnim }]}>
        {FEATURES.map((feature, index) => (
          <View
            key={feature.icon}
            style={[styles.featureRow, index !== FEATURES.length - 1 && styles.featureRowSpacing]}
          >
            <View style={styles.featureIconWrap}>
              <Ionicons name={feature.icon} size={20} color="#10B981" />
            </View>
            <View style={styles.featureTextWrap}>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureDescription}>{feature.description}</Text>
            </View>
          </View>
        ))}
      </Animated.View>

      {/* ===== ACTIONS ===== */}
      <Animated.View style={[styles.actionsSection, { opacity: actionsAnim }]}>
        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.85} onPress={onGetStarted}>
          <Text style={styles.primaryButtonText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.6} onPress={onSignIn}>
          <Text style={styles.secondaryButtonText}>
            Already have an account? <Text style={styles.secondaryButtonAccent}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
  },

  /* Hero */
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: height * 0.06,
    paddingBottom: 12,
  },
  logo: {
    width: width * 0.72,
    height: height * 0.22,
  },

  /* Headline */
  headlineSection: {
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 28,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#10B981',
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 21,
    letterSpacing: 0.1,
    paddingHorizontal: 6,
  },

  /* Features */
  featuresSection: {
    marginBottom: 28,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureRowSpacing: {
    marginBottom: 16,
  },
  featureIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  featureTextWrap: {
    flex: 1,
    paddingTop: 2,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },

  /* Actions */
  actionsSection: {
    marginTop: 'auto',
    paddingBottom: Platform.OS === 'ios' ? 12 : 20,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    height: 56,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  secondaryButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  secondaryButtonText: {
    fontSize: 14,
    color: '#6B7280',
  },
  secondaryButtonAccent: {
    color: '#10B981',
    fontWeight: '600',
  },
})

export default WelcomeScreen
