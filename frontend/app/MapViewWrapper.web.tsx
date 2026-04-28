// MapViewWrapper.tsx
import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface MapViewWrapperProps {
  ref?: any;
  style?: any;
  initialRegion?: any;
  children?: React.ReactNode;
  onPress?: (event: any) => void;
}

// This is the web version that doesn't require react-native-maps
export const MapViewWrapper = React.forwardRef((props: MapViewWrapperProps, ref) => {
  return (
    <View style={[props.style, styles.webMapContainer]}>
      <View style={styles.webMapFallback}>
        <Text style={styles.webMapText}>📍 Map View</Text>
        <Text style={styles.webMapHint}>Interactive map available on mobile devices</Text>
        <View style={styles.webLocationsList}>
          <Text style={styles.webLocationsTitle}>Available Locations:</Text>
          <View style={styles.webLocationsGrid}>
            {/* You can list locations here if needed */}
          </View>
        </View>
      </View>
    </View>
  );
});

// Mock Marker component for web
export const MarkerWrapper = ({ children, coordinate, title, description }: any) => {
  return <View>{children}</View>;
};

// Mock Callout component for web
export const CalloutWrapper = ({ children }: any) => {
  return <View>{children}</View>;
};

const styles = StyleSheet.create({
  webMapContainer: {
    backgroundColor: '#f8f9fa',
  },
  webMapFallback: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  webMapText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#01311F',
    marginBottom: 10,
  },
  webMapHint: {
    fontSize: 16,
    color: '#718096',
    textAlign: 'center',
    marginBottom: 20,
  },
  webLocationsList: {
    width: '100%',
    marginTop: 20,
  },
  webLocationsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#01311F',
    marginBottom: 10,
  },
  webLocationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});