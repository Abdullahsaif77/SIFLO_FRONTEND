import React from 'react'
import { Animated } from 'react-native'

type Props = {
  anim: Animated.Value
  children: React.ReactNode
  offset?: number
}

export function FadeInView({ anim, children, offset = 16 }: Props): React.JSX.Element {
  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [offset, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  )
}
