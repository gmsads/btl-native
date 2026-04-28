// app/_layout.tsx - Updated to remove duplicate headers

import { useColorScheme } from '@/hooks/use-color-scheme';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar, View, ActivityIndicator } from 'react-native';
import 'react-native-reanimated';

// Loading screen component
function LoadingScreen() {
  return (
    <View 
      style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#01311F' 
      }}
    >
      <ActivityIndicator size="large" color="#C6AA58" />
    </View>
  );
}

export const unstable_settings = {
  // Remove this if not using tabs
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  
  const isLoading = false;
  const user = null;

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar backgroundColor="#01311F" barStyle="light-content" />
      
      <Stack screenOptions={{ headerShown: false }}>
        {/* Index/Home screen */}
        <Stack.Screen name="index" />
        
        {/* Login screen */}
        <Stack.Screen name="login" />
        
        {/* Dashboard screens - headers are handled inside components */}
        <Stack.Screen name="WorkerDashboard" />
        <Stack.Screen name="AdminDashboard" />
        <Stack.Screen name="OwnerDashboard" />
        <Stack.Screen name="ClientDashboard" />
        
        {/* Other screens */}
        <Stack.Screen name="ServiceDetails" />
        <Stack.Screen name="ServiceList" />
        <Stack.Screen name="Workerdetails" />
        <Stack.Screen name="AddService" />
        <Stack.Screen name="ImageUpload" />
        
        {/* Modal screen */}
        <Stack.Screen 
          name="modal" 
          options={{ 
            presentation: 'modal' 
          }} 
        />
      </Stack>
    </ThemeProvider>
  );
}