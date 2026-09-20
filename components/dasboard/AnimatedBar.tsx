import React, { useEffect, useState } from 'react'
import { Animated, Easing } from 'react-native'

type Props = {
  height: number
  color: string
  delay: number
}

export function AnimatedBar({ height, color, delay }: Props): React.JSX.Element {
  const [anim] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 550,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [anim, delay])

  return (
    <Animated.View
      className="w-7 rounded-t-md"
      style={{
        height: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, height],
        }),
        backgroundColor: color,
      }}
    />
  )
}
