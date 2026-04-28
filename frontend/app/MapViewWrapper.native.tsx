// MapViewWrapper.native.tsx
import React from 'react';
import MapView, { Marker, Callout } from 'react-native-maps';
import { View, StyleSheet } from 'react-native';

interface MapViewWrapperProps {
  ref?: any;
  style?: any;
  initialRegion?: any;
  children?: React.ReactNode;
  onPress?: (event: any) => void;
}

export const MapViewWrapper = React.forwardRef((props: MapViewWrapperProps, ref) => {
  return <MapView ref={ref} {...props} />;
});

export const MarkerWrapper = Marker;
export const CalloutWrapper = Callout;