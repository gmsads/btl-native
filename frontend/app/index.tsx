// import { useRouter } from 'expo-router';
// import React from 'react';
// import {
//     Dimensions,
//     ImageBackground,
//     StatusBar as RNStatusBar,
//     SafeAreaView,
//     StyleSheet,
//     Text,
//     TouchableOpacity,
//     View,
// } from 'react-native'; // Import RN StatusBar

// const { width, height } = Dimensions.get('window');
// const isMobile = width <= 768;

// export default function LandingPage() {
//   const router = useRouter();

//   return (
//     <SafeAreaView style={styles.container}>
//       <RNStatusBar backgroundColor="#01311F" barStyle="light-content" />
//       <ImageBackground
//         source={{
//           uri: 'https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
//         }}
//         style={styles.background}
//       >
//         <View style={styles.overlay}>
//           <View style={styles.content}>
//             <Text style={styles.title}>BTL Manager</Text>
//             <Text style={styles.subtitle}>
//               Professional Service Management Platform
//             </Text>
            
//             <View style={styles.buttonsContainer}>
//               <TouchableOpacity
//                 style={styles.loginButton}
//                 onPress={() => router.push('/login')}
//                 activeOpacity={0.8}
//               >
//                 <Text style={styles.loginButtonText}>Login</Text>
//               </TouchableOpacity>
              
//               <TouchableOpacity
//                 style={styles.registerButton}
//                 onPress={() => router.push('/login?register=true')}
//                 activeOpacity={0.8}
//               >
//                 <Text style={styles.registerButtonText}>Create Account</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       </ImageBackground>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#01311F',
//   },
//   background: {
//     flex: 1,
//     width: '100%',
//     height: '100%',
//   },
//   overlay: {
//     flex: 1,
//     backgroundColor: 'rgba(1, 49, 31, 0.85)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//   },
//   content: {
//     alignItems: 'center',
//     maxWidth: 600,
//     width: '100%',
//   },
//   title: {
//     fontSize: isMobile ? 48 : 72,
//     fontWeight: '900',
//     color: '#C6AA58',
//     textAlign: 'center',
//     marginBottom: 20,
//     letterSpacing: -1,
//   },
//   subtitle: {
//     fontSize: isMobile ? 20 : 28,
//     color: '#ffffff',
//     textAlign: 'center',
//     marginBottom: 60,
//     lineHeight: 1.4,
//     opacity: 0.9,
//   },
//   buttonsContainer: {
//     width: '100%',
//     gap: 20,
//     maxWidth: 400,
//   },
//   loginButton: {
//     backgroundColor: '#C6AA58',
//     paddingVertical: 18,
//     borderRadius: 25,
//     alignItems: 'center',
//     elevation: 5,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 5,
//   },
//   loginButtonText: {
//     color: '#01311F',
//     fontSize: 18,
//     fontWeight: '700',
//     letterSpacing: 0.5,
//   },
//   registerButton: {
//     backgroundColor: 'transparent',
//     paddingVertical: 18,
//     borderRadius: 25,
//     alignItems: 'center',
//     borderWidth: 2,
//     borderColor: '#C6AA58',
//   },
//   registerButtonText: {
//     color: '#C6AA58',
//     fontSize: 18,
//     fontWeight: '600',
//   },
// });

// app/index.tsx
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  // Redirect to login or your main screen
  return <Redirect href="/login" />;
  
  // OR if you want a loading screen:
  // return (
  //   <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
  //     <ActivityIndicator size="large" />
  //   </View>
  // );
}