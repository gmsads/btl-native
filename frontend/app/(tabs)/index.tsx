// import { useRouter } from 'expo-router';
// import React from 'react';
// import { SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';

// export default function DashboardScreen() {
//   const router = useRouter();

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar backgroundColor="#01311F" barStyle="light-content" /> {/* Fixed */}
//       <View style={styles.header}>
//         <Text style={styles.title}>Dashboard</Text>
//         <Text style={styles.subtitle}>Welcome back!</Text>
//       </View>
      
//       <View style={styles.content}>
//         <Text style={styles.welcomeText}>
//           You are now logged in to BTL Manager
//         </Text>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#F3F2ED',
//   },
//   header: {
//     backgroundColor: '#01311F',
//     padding: 20,
//     paddingTop: 40,
//   },
//   title: {
//     fontSize: 28,
//     fontWeight: 'bold',
//     color: '#C6AA58',
//   },
//   subtitle: {
//     fontSize: 16,
//     color: '#ffffff',
//     opacity: 0.9,
//     marginTop: 5,
//   },
//   content: {
//     flex: 1,
//     padding: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   welcomeText: {
//     fontSize: 18,
//     color: '#2d3748',
//     textAlign: 'center',
//   },
// });