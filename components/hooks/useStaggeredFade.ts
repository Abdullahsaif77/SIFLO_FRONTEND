import { useEffect, useState } from 'react'
import { Animated, Easing } from 'react-native'

export function useStaggeredFade(count: number, delay = 90): Animated.Value[] {
  const [anims] = useState(() => Array.from({ length: count }, () => new Animated.Value(0)))

  useEffect(() => {
    Animated.stagger(
      delay,
      anims.map((a) =>
        Animated.timing(a, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    ).start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return anims
}
