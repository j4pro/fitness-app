import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg from 'react-native-svg';

/**
 * An Svg that always covers its parent. Sized from the measured layout,
 * because on Android a percentage/absoluteFill Svg keeps its first size
 * when the parent later grows.
 */
export function SvgFill({ children }: { children: React.ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize(s =>
      s.w === width && s.h === height ? s : { w: width, h: height },
    );
  };
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
      pointerEvents="none"
    >
      {size.w > 0 ? (
        <Svg width={size.w} height={size.h}>
          {children}
        </Svg>
      ) : null}
    </View>
  );
}
