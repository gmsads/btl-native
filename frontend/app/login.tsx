import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import api from './utils/api';
import MapView, { Marker, Callout } from 'react-native-maps';

const { width, height } = Dimensions.get('window');
const isMobile = width <= 768;

const colors = {
  primary: '#01311F',
  primaryLight: '#1a4731',
  primaryDark: '#001a0f',
  secondary: '#C6AA58',
  secondaryLight: '#d4b96a',
  secondaryDark: '#b8994a',
  background: '#F3F2ED',
  white: '#ffffff',
  lightGrey: '#f8f9fa',
  border: '#e9ecef',
  text: '#2d3748',
  textLight: '#718096',
  success: '#38a169',
  warning: '#d69e2e',
  danger: '#e53e3e',
  info: '#3182ce',
  shadowDark: '#000914',
};

// Define the VanLocation interface
interface VanLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  status: string;
  phone: string;
}

// Complete van locations from the screenshot
const mobileVanLocations: VanLocation[] = [
  { id: 1, name: "Cyber Gateway", latitude: 17.4399, longitude: 78.3792, address: "Cyber Gateway, Hyderabad", status: "Active", phone: "+91 98765 43210" },
  { id: 2, name: "Nexiliabs", latitude: 17.4415, longitude: 78.3805, address: "Nexiliabs, Hyderabad", status: "Active", phone: "+91 98765 43211" },
  { id: 3, name: "Cyber Pearl", latitude: 17.4432, longitude: 78.3821, address: "Cyber Pearl, Hyderabad", status: "Busy", phone: "+91 98765 43212" },
  { id: 4, name: "HSBC", latitude: 17.4448, longitude: 78.3838, address: "HSBC, Hyderabad", status: "Active", phone: "+91 98765 43213" },
  { id: 5, name: "Cyber Pearl II", latitude: 17.4465, longitude: 78.3855, address: "Cyber Pearl II, Hyderabad", status: "Available", phone: "+91 98765 43214" },
  { id: 6, name: "Cyber Pearl I", latitude: 17.4480, longitude: 78.3870, address: "Cyber Pearl I, Hyderabad", status: "Active", phone: "+91 98765 43215" },
  { id: 7, name: "TCS Deccan Park", latitude: 17.4495, longitude: 78.3885, address: "TCS Deccan Park, Hyderabad", status: "Busy", phone: "+91 98765 43216" },
  { id: 8, name: "Indian", latitude: 17.4510, longitude: 78.3900, address: "Indian, Hyderabad", status: "Active", phone: "+91 98765 43217" },
  { id: 9, name: "Gachibowli", latitude: 17.4400, longitude: 78.3489, address: "Gachibowli, Hyderabad", status: "Active", phone: "+91 98765 43218" },
  { id: 10, name: "Secunderabad", latitude: 17.4550, longitude: 78.5020, address: "Secunderabad, Hyderabad", status: "Available", phone: "+91 98765 43219" },
  { id: 11, name: "Banjara Hills", latitude: 17.4150, longitude: 78.4500, address: "Banjara Hills, Hyderabad", status: "Busy", phone: "+91 98765 43220" },
  { id: 12, name: "Kukatpally", latitude: 17.4848, longitude: 78.3997, address: "Kukatpally, Hyderabad", status: "Active", phone: "+91 98765 43221" },
  { id: 13, name: "Dilsukhnagar", latitude: 17.3670, longitude: 78.5270, address: "Dilsukhnagar, Hyderabad", status: "Active", phone: "+91 98765 43222" },
  { id: 14, name: "Ameerpet", latitude: 17.4360, longitude: 78.4490, address: "Ameerpet, Hyderabad", status: "Busy", phone: "+91 98765 43223" },
  { id: 15, name: "Jubilee Hills", latitude: 17.4316, longitude: 78.4033, address: "Jubilee Hills, Hyderabad", status: "Active", phone: "+91 98765 43224" },
  { id: 16, name: "Van", latitude: 17.4250, longitude: 78.3950, address: "Van Location, Hyderabad", status: "Available", phone: "+91 98765 43225" },
  { id: 17, name: "Hegaz", latitude: 17.4180, longitude: 78.4120, address: "Hegaz, Hyderabad", status: "Active", phone: "+91 98765 43226" },
  { id: 18, name: "Sree Nilayam", latitude: 17.4220, longitude: 78.4200, address: "Sree Nilayam, Hyderabad", status: "Active", phone: "+91 98765 43227" },
  { id: 19, name: "Apartment", latitude: 17.4280, longitude: 78.4280, address: "Apartment Complex, Hyderabad", status: "Busy", phone: "+91 98765 43228" },
  { id: 20, name: "Melange Pvt Ltd Tower", latitude: 17.4350, longitude: 78.4350, address: "Melange Pvt Ltd Tower, Hyderabad", status: "Active", phone: "+91 98765 43229" },
];

interface Slide {
  image: string;
  mobileImage: string;
  title: string;
  description: string;
}

interface Feature {
  image: string;
  title: string;
  description: string;
}

const slides: Slide[] = [
  {
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
    mobileImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    title: 'Real-time Monitoring',
    description: 'Track service progress with live updates and comprehensive dashboards',
  },
  {
    image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
    mobileImage: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    title: 'Advanced Analytics',
    description: 'Gain insights with powerful data visualization and reporting tools',
  },
  {
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80',
    mobileImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    title: 'Team Collaboration',
    description: 'Seamlessly coordinate with your team across multiple projects',
  },
];

const features: Feature[] = [
  {
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
    title: 'Real-time Monitoring',
    description: 'Track service progress with live updates and comprehensive dashboards for better decision making.',
  },
  {
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
    title: 'Image Management',
    description: 'Upload, organize, and track images with automatic progress calculation and status updates.',
  },
  {
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
    title: 'Performance Tracking',
    description: 'Monitor key metrics and performance indicators with detailed analytics and reports.',
  },
];

function LoginPage() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedVan, setSelectedVan] = useState<VanLocation | null>(null);
  
  const mapRef = useRef<MapView>(null);
  
  const [loginFormData, setLoginFormData] = useState({
    contactNumber: '',
    password: '',
  });
  
  const [registerFormData, setRegisterFormData] = useState({
    username: '',
    contactNumber: '',
    password: '',
    confirmPassword: '',
    email: '',
    role: 'user' as 'user' | 'client' | 'owner',
    businessName: '',
    ownerLevel: '',
  });
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const carouselRef = useRef<ScrollView>(null);
  const slideInterval = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const featureAnimations = useRef<Array<{
    opacity: Animated.Value;
    translateY: Animated.Value;
    scale: Animated.Value;
    rotateY: Animated.Value;
    rotateX: Animated.Value;
    shadowOpacity: Animated.Value;
  }>>([]).current;

  const [isHoveringFeature, setIsHoveringFeature] = useState(-1);
  const titleColorAnim = useRef(new Animated.Value(0)).current;
  const sectionRef = useRef<View>(null);

  const animationsRef = useRef<Animated.CompositeAnimation[]>([]);
  const activeFeatureAnimations = useRef<{[key: string]: Animated.CompositeAnimation}>({});
  const animationsStarted = useRef(false);

  const handleWebMouseEnter = (index: number) => {
    if (Platform.OS === 'web') {
      handleMouseEnterFeature(index);
    }
  };

  const handleWebMouseLeave = (index: number) => {
    if (Platform.OS === 'web') {
      handleMouseLeaveFeature(index);
    }
  };

  const handleSectionMouseEnter = () => {
    if (Platform.OS === 'web') {
      Animated.timing(titleColorAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: false,
        easing: Easing.out(Easing.cubic),
      }).start();
    }
  };

  const handleSectionMouseLeave = () => {
    if (Platform.OS === 'web') {
      Animated.timing(titleColorAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: false,
        easing: Easing.out(Easing.cubic),
      }).start();
    }
  };

  const animateToVanLocation = (van: VanLocation) => {
    if (mapRef.current && Platform.OS !== 'web') {
      mapRef.current.animateToRegion({
        latitude: van.latitude,
        longitude: van.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 1000);
    }
  };

  useEffect(() => {
    if (featureAnimations.length === 0) {
      features.forEach(() => {
        featureAnimations.push({
          opacity: new Animated.Value(0),
          translateY: new Animated.Value(50),
          scale: new Animated.Value(1),
          rotateY: new Animated.Value(0),
          rotateX: new Animated.Value(0),
          shadowOpacity: new Animated.Value(0.4),
        });
      });
    }

    return () => {
      animationsRef.current.forEach(animation => {
        if (animation && animation.stop) {
          animation.stop();
        }
      });
      Object.values(activeFeatureAnimations.current).forEach(animation => {
        if (animation && animation.stop) {
          animation.stop();
        }
      });
    };
  }, []);

  useEffect(() => {
    if (params.register === 'true') {
      setShowRegisterModal(true);
      setShowLoginModal(false);
      setMessage('');
    }
  }, [params]);

  useEffect(() => {
    if (showLoginModal || showRegisterModal) {
      if (slideInterval.current) {
        clearInterval(slideInterval.current);
        slideInterval.current = null;
      }
    } else {
      slideInterval.current = setInterval(() => {
        const nextSlide = (currentSlide + 1) % slides.length;
        setCurrentSlide(nextSlide);
        
        if (carouselRef.current) {
          carouselRef.current.scrollTo({
            x: nextSlide * width,
            animated: true,
          });
        }
      }, 5000);
    }
    
    return () => {
      if (slideInterval.current) {
        clearInterval(slideInterval.current);
      }
    };
  }, [currentSlide, slides.length, showLoginModal, showRegisterModal]);

  useEffect(() => {
    if (animationsStarted.current) return;
    animationsStarted.current = true;

    const parallelAnim = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 800,
        delay: 500,
        useNativeDriver: true,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      })
    ]);
    
    animationsRef.current.push(parallelAnim);
    parallelAnim.start();

    if (featureAnimations.length > 0) {
      featureAnimations.forEach((anim, index) => {
        const parallelFeatureAnim = Animated.parallel([
          Animated.timing(anim.opacity, {
            toValue: 1,
            duration: 600,
            delay: index * 200,
            useNativeDriver: true,
          }),
          Animated.timing(anim.translateY, {
            toValue: 0,
            duration: 600,
            delay: index * 200,
            useNativeDriver: true,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
          })
        ]);
        animationsRef.current.push(parallelFeatureAnim);
        parallelFeatureAnim.start();
      });
    }

    const colorAnim = Animated.timing(titleColorAnim, {
      toValue: 0.3,
      duration: 1000,
      useNativeDriver: false,
      easing: Easing.out(Easing.cubic),
    });
    animationsRef.current.push(colorAnim);
    colorAnim.start();
  }, []);

  const handleScroll = (event: any) => {
    const slideWidth = width;
    const currentIndex = Math.round(event.nativeEvent.contentOffset.x / slideWidth);
    setCurrentSlide(currentIndex);
  };

  const handleLoginChange = (field: string, value: string) => {
    setLoginFormData({
      ...loginFormData,
      [field]: value,
    });
  };

  const handleRegisterChange = (field: string, value: string) => {
    setRegisterFormData({
      ...registerFormData,
      [field]: value,
    });
  };

  const handleLoginSubmit = async () => {
    Keyboard.dismiss();
    setLoading(true);
    setMessage('');

    const mobileRegex = /^[0-9]{10,15}$/;
    if (!mobileRegex.test(loginFormData.contactNumber)) {
      setMessage('Please enter a valid mobile number (10-15 digits)');
      setLoading(false);
      return;
    }

    if (!loginFormData.password) {
      setMessage('Password is required');
      setLoading(false);
      return;
    }

    try {
      const response = await api.auth.login(
        loginFormData.contactNumber,
        loginFormData.password
      );

      if (response.success && response.user && response.token) {
        setMessage('✅ Login successful! Redirecting...');
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setLoginFormData({ contactNumber: '', password: '' });
        setShowLoginModal(false);
        
        const userData = {
          user: JSON.stringify(response.user),
          token: response.token
        };
        
        const userRole = response.user.role.toLowerCase();
        
        switch (userRole) {
          case 'owner':
            router.replace({
              pathname: '/OwnerDashboard',
              params: userData
            });
            break;
          case 'user':
            router.replace({
              pathname: '/WorkerDashboard',
              params: userData
            });
            break;
          case 'client':
            router.replace({
              pathname: '/ClientDashboard',
              params: userData
            });
            break;
          case 'admin':
            router.replace({
              pathname: '/AdminDashboard',
              params: userData
            });
            break;            
          default:
            setMessage(`❌ Unknown user role: ${userRole}`);
            setLoading(false);
            return;
        }
      } else {
        setMessage(response.message || '❌ Login failed. Please check your credentials.');
        setLoading(false);
      }
    } catch (error: any) {
      let errorMessage = '❌ Error during login';
      if (error.message && error.message.includes('Network request failed')) {
        errorMessage = '🌐 Network error. Please check your connection and ensure backend is running.';
      } else if (error.message && error.message.includes('Failed to fetch')) {
        errorMessage = '🔌 Cannot connect to server. Make sure backend is running.';
      } else {
        errorMessage = error.message || '❌ Error during login';
      }
      
      setMessage(errorMessage);
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async () => {
    Keyboard.dismiss();
    setLoading(true);
    setMessage('');

    if (!registerFormData.username.trim()) {
      setMessage('❌ Username is required');
      setLoading(false);
      return;
    }

    if (!registerFormData.contactNumber.trim()) {
      setMessage('❌ Mobile number is required');
      setLoading(false);
      return;
    }

    if (!registerFormData.password) {
      setMessage('❌ Password is required');
      setLoading(false);
      return;
    }

    if (registerFormData.password !== registerFormData.confirmPassword) {
      setMessage('❌ Passwords do not match');
      setLoading(false);
      return;
    }

    const mobileRegex = /^[0-9]{10,15}$/;
    if (!mobileRegex.test(registerFormData.contactNumber)) {
      setMessage('❌ Please enter a valid mobile number (10-15 digits)');
      setLoading(false);
      return;
    }

    if (registerFormData.password.length < 6) {
      setMessage('❌ Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (registerFormData.role === 'client' && !registerFormData.businessName.trim()) {
      setMessage('❌ Business name is required for client registration');
      setLoading(false);
      return;
    }

    if (registerFormData.role === 'owner' && !registerFormData.ownerLevel) {
      setMessage('❌ Owner level is required for owner registration');
      setLoading(false);
      return;
    }

    if (registerFormData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(registerFormData.email)) {
        setMessage('❌ Please enter a valid email address');
        setLoading(false);
        return;
      }
    }

    try {
      const response = await api.auth.register(
        registerFormData.username,
        registerFormData.contactNumber,
        registerFormData.password,
        registerFormData.role,
        registerFormData.email || undefined,
        registerFormData.role === 'client' ? registerFormData.businessName : undefined,
        registerFormData.role === 'owner' ? registerFormData.ownerLevel : undefined
      );

      if (response.success && response.user && response.token) {
        setMessage('✅ Registration successful! Logging you in...');
        
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        setRegisterFormData({
          username: '',
          contactNumber: '',
          password: '',
          confirmPassword: '',
          email: '',
          role: 'user',
          businessName: '',
          ownerLevel: '',
        });

        setShowRegisterModal(false);
        setShowLoginModal(true);
        setLoginFormData({
          contactNumber: registerFormData.contactNumber,
          password: registerFormData.password
        });
        
        handleLoginSubmit();
      } else {
        setMessage(response.message || '❌ Registration failed');
        setLoading(false);
      }
    } catch (error: any) {
      let errorMessage = '❌ Error during registration';
      if (error.message && error.message.includes('Network request failed')) {
        errorMessage = '🌐 Network error. Please check your connection.';
      } else if (error.message && error.message.includes('Failed to fetch')) {
        errorMessage = '🔌 Cannot connect to server. Make sure backend is running.';
      } else {
        errorMessage = error.message || '❌ Error during registration';
      }
      
      setMessage(errorMessage);
      setLoading(false);
    }
  };

  const openLoginModal = () => {
    setShowLoginModal(true);
    setShowRegisterModal(false);
    setMessage('');
    setLoginFormData({
      contactNumber: '',
      password: '',
    });
  };

  const openRegisterModal = () => {
    setShowRegisterModal(true);
    setShowLoginModal(false);
    setMessage('');
    setRegisterFormData({
      username: '',
      contactNumber: '',
      password: '',
      confirmPassword: '',
      email: '',
      role: 'user',
      businessName: '',
      ownerLevel: '',
    });
  };

  const closeModals = () => {
    setShowLoginModal(false);
    setShowRegisterModal(false);
    setMessage('');
    setLoading(false);
    setLoginFormData({
      contactNumber: '',
      password: '',
    });
    setRegisterFormData({
      username: '',
      contactNumber: '',
      password: '',
      confirmPassword: '',
      email: '',
      role: 'user',
      businessName: '',
      ownerLevel: '',
    });
  };

  const switchToLogin = () => {
    setShowRegisterModal(false);
    setShowLoginModal(true);
    setMessage('');
    setLoginFormData({
      contactNumber: '',
      password: '',
    });
  };

  const switchToRegister = () => {
    setShowLoginModal(false);
    setShowRegisterModal(true);
    setMessage('');
    setRegisterFormData({
      username: '',
      contactNumber: '',
      password: '',
      confirmPassword: '',
      email: '',
      role: 'user',
      businessName: '',
      ownerLevel: '',
    });
  };

  const animateButton = (animation: Animated.Value) => {
    Animated.sequence([
      Animated.timing(animation, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(animation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleMouseEnterFeature = (index: number) => {
    setIsHoveringFeature(index);
    const anim = featureAnimations[index];
    
    if (anim) {
      const key = `feature-${index}`;
      if (activeFeatureAnimations.current[key]) {
        activeFeatureAnimations.current[key].stop();
      }
      
      const parallelAnim = Animated.parallel([
        Animated.spring(anim.scale, {
          toValue: 1.08,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.spring(anim.translateY, {
          toValue: -15,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.timing(anim.rotateY, {
          toValue: 0.5,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(anim.rotateX, {
          toValue: 0.2,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(anim.shadowOpacity, {
          toValue: 0.6,
          duration: 300,
          useNativeDriver: false,
        }),
      ]);
      
      activeFeatureAnimations.current[key] = parallelAnim;
      parallelAnim.start();
    }
  };

  const handleMouseLeaveFeature = (index: number) => {
    setIsHoveringFeature(-1);
    const anim = featureAnimations[index];
    
    if (anim) {
      const key = `feature-${index}`;
      if (activeFeatureAnimations.current[key]) {
        activeFeatureAnimations.current[key].stop();
      }
      
      const parallelAnim = Animated.parallel([
        Animated.spring(anim.scale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.spring(anim.translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.timing(anim.rotateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(anim.rotateX, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(anim.shadowOpacity, {
          toValue: 0.4,
          duration: 300,
          useNativeDriver: false,
        }),
      ]);
      
      activeFeatureAnimations.current[key] = parallelAnim;
      parallelAnim.start();
    }
  };

  const renderHeader = () => (
    <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primary }]} />
      
      <View style={styles.headerContent}>
        <View style={styles.logoContainer}>
          <View style={[styles.logoIcon, { backgroundColor: colors.secondary }]}>
            <Text style={styles.logoIconText}>BTL</Text>
          </View>
          <Text style={styles.logoText}>BTL Manager</Text>
        </View>

        <View style={styles.authButtons}>
          <TouchableOpacity
            style={[styles.registerButton, { borderColor: colors.secondaryLight }]}
            onPress={openRegisterModal}
            activeOpacity={0.8}
            onPressIn={() => animateButton(scaleAnim)}
          >
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <Text style={styles.registerButtonText} numberOfLines={1} adjustsFontSizeToFit>
                {isMobile ? 'Sign Up' : 'Create Account'}
              </Text>
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.loginButton, { backgroundColor: colors.secondary }]}
            onPress={openLoginModal}
            activeOpacity={0.8}
            onPressIn={() => animateButton(scaleAnim)}
          >
            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <Text style={styles.loginButtonText} numberOfLines={1} adjustsFontSizeToFit>
                {isMobile ? 'Login' : 'Login'}
              </Text>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  const renderCarousel = () => (
    <View style={styles.carouselContainer}>
      <ScrollView
        ref={carouselRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
      >
        {slides.map((slide, index) => (
          <View key={index} style={styles.slide}>
            <Image
              source={{ uri: isMobile ? slide.mobileImage : slide.image }}
              style={styles.slideImage}
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(1, 49, 31, 0.6)' }]} />
            <Animated.View 
              style={[
                styles.slideOverlay,
                {
                  opacity: slideAnim,
                  transform: [{ scale: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1.1, 1]
                  })}]
                }
              ]}
            >
              <Animated.View 
                style={[
                  styles.slideContent,
                  {
                    opacity: slideAnim,
                    transform: [{
                      translateY: slideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [50, 0]
                      })
                    }]
                  }
                ]}
              >
                <Text style={styles.slideTitle}>{slide.title}</Text>
                <Text style={styles.slideDescription}>{slide.description}</Text>
              </Animated.View>
            </Animated.View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dotsContainer}>
        {slides.map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.dot, index === currentSlide && styles.activeDot]}
            onPress={() => {
              setCurrentSlide(index);
              if (carouselRef.current) {
                carouselRef.current.scrollTo({
                  x: index * width,
                  animated: true,
                });
              }
            }}
            activeOpacity={0.7}
          />
        ))}
      </View>
    </View>
  );

  const renderFeatures = () => (
    <View 
      style={[styles.featuresSection, { backgroundColor: colors.white }]}
      ref={sectionRef}
      {...(Platform.OS === 'web' ? {
        onMouseEnter: handleSectionMouseEnter,
        onMouseLeave: handleSectionMouseLeave,
      } : {})}
    >
      <Animated.Text 
        style={[
          styles.sectionTitle,
          {
            opacity: slideAnim,
            transform: [
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0]
                })
              }
            ],
            color: titleColorAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [colors.primary, colors.secondaryLight]
            }),
          }
        ]}
      >
        {isMobile ? 'Features' : 'Powerful Features'}
      </Animated.Text>
      
      <View style={isMobile ? styles.featuresGridMobile : styles.featuresGridDesktop}>
        {features.map((feature, index) => {
          const anim = featureAnimations[index];
          if (!anim) return null;
          
          return (
            <View
              key={index}
              {...(Platform.OS === 'web' ? {
                onMouseEnter: () => handleWebMouseEnter(index),
                onMouseLeave: () => handleWebMouseLeave(index),
              } : {})}
              style={styles.featureCardWrapper}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  if (isMobile) {
                    Animated.sequence([
                      Animated.timing(anim.scale, {
                        toValue: 0.95,
                        duration: 100,
                        useNativeDriver: true,
                      }),
                      Animated.timing(anim.scale, {
                        toValue: 1,
                        duration: 100,
                        useNativeDriver: true,
                      }),
                    ]).start();
                  }
                }}
              >
                <Animated.View 
                  style={[
                    styles.featureCard,
                    {
                      opacity: anim.opacity,
                      transform: [
                        { translateY: anim.translateY },
                        { scale: anim.scale },
                        {
                          rotateY: anim.rotateY.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '5deg']
                          })
                        },
                        {
                          rotateX: anim.rotateX.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '2deg']
                          })
                        }
                      ],
                      marginHorizontal: isMobile ? 0 : 10,
                      marginBottom: isMobile ? 30 : 0,
                      shadowOpacity: anim.shadowOpacity,
                    }
                  ]}
                >
                  <Image source={{ uri: feature.image }} style={styles.featureImage} />
                  <View style={styles.featureContent}>
                    <Text style={styles.featureTitle}>{feature.title}</Text>
                    <Text style={styles.featureDescription}>{feature.description}</Text>
                  </View>
                </Animated.View>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
  );

  const renderMapSection = () => (
    <View style={styles.mapSection}>
      <Animated.Text 
        style={[
          styles.sectionTitle,
          {
            opacity: slideAnim,
            transform: [
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0]
                })
              }
            ],
            color: colors.primary,
          }
        ]}
      >
        Mobile Van Locations
      </Animated.Text>
      
      <Text style={styles.mapSubtitle}>
        Track our mobile vans across Hyderabad
      </Text>
      
      {/* Single Card Container */}
      <View style={styles.singleCardContainer}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardHeaderTitle}>📍 Hyderabad Vans</Text>
          <Text style={styles.cardHeaderCount}>{mobileVanLocations.length} vans available</Text>
        </View>
        
        {/* Map Container inside Card */}
        <View style={styles.mapContainerInsideCard}>
          {Platform.OS === 'web' ? (
            <View style={styles.webMapFallback}>
              <Text style={styles.webMapText}>📍 Map View</Text>
              <Text style={styles.webMapHint}>Interactive map available on mobile devices</Text>
            </View>
          ) : (
            <MapView
              ref={mapRef}
              style={styles.mapInsideCard}
              initialRegion={{
                latitude: 17.4400,
                longitude: 78.3800,
                latitudeDelta: 0.15,
                longitudeDelta: 0.15,
              }}
            >
              {mobileVanLocations.map((van) => (
                <Marker
                  key={van.id}
                  coordinate={{
                    latitude: van.latitude,
                    longitude: van.longitude,
                  }}
                  title={van.name}
                  description={van.address}
                >
                  <View style={styles.markerContainer}>
                    <View style={[
                      styles.marker,
                      van.status === 'Active' ? styles.markerActive :
                      van.status === 'Busy' ? styles.markerBusy :
                      styles.markerAvailable
                    ]}>
                      <Text style={styles.markerText}>🚐</Text>
                    </View>
                  </View>
                  <Callout>
                    <View style={styles.callout}>
                      <Text style={styles.calloutTitle}>{van.name}</Text>
                      <Text style={styles.calloutAddress}>{van.address}</Text>
                      <Text style={styles.calloutStatus}>Status: {van.status}</Text>
                      <Text style={styles.calloutPhone}>{van.phone}</Text>
                    </View>
                  </Callout>
                </Marker>
              ))}
            </MapView>
          )}
        </View>
        
        {/* Vans List inside Card */}
        <ScrollView 
          style={styles.vansListInsideCard}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={styles.vansListContentInsideCard}
        >
          {mobileVanLocations.map((van) => (
            <TouchableOpacity
              key={van.id}
              style={[
                styles.vanListItemInsideCard,
                selectedVan?.id === van.id && styles.vanListItemSelected
              ]}
              onPress={() => {
                setSelectedVan(van);
                animateToVanLocation(van);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.vanListIconContainerInsideCard}>
                <View style={[
                  styles.vanListIconInsideCard,
                  van.status === 'Active' ? styles.vanIconActive :
                  van.status === 'Busy' ? styles.vanIconBusy :
                  styles.vanIconAvailable,
                  selectedVan?.id === van.id && styles.vanListIconSelected
                ]}>
                  <Text style={styles.vanListIconTextInsideCard}>🚐</Text>
                </View>
              </View>
              
              <View style={styles.vanListInfoInsideCard}>
                <Text style={[
                  styles.vanListNameInsideCard,
                  selectedVan?.id === van.id && styles.vanListNameSelected
                ]}>{van.name}</Text>
                <Text style={styles.vanListAddressInsideCard}>{van.address}</Text>
                <View style={styles.vanListStatusContainerInsideCard}>
                  <View style={[
                    styles.vanListStatusDotInsideCard,
                    van.status === 'Active' ? styles.statusActive :
                    van.status === 'Busy' ? styles.statusBusy :
                    styles.statusAvailable
                  ]} />
                  <Text style={styles.vanListStatusTextInsideCard}>{van.status}</Text>
                </View>
              </View>
              
              <View style={styles.vanListArrowInsideCard}>
                <Text style={styles.vanListArrowTextInsideCard}>›</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );

  const renderLoginModal = () => (
    <Modal
      visible={showLoginModal}
      animationType="fade"
      transparent={true}
      onRequestClose={closeModals}
    >
      <TouchableWithoutFeedback onPress={closeModals}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View 
              style={[
                styles.modalContent,
                {
                  transform: [{
                    scale: fadeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1]
                    })
                  }]
                }
              ]}
            >
              <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.white, borderRadius: isMobile ? 24 : 30 }]} />
              
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModals}
                activeOpacity={0.7}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>

              <Text style={styles.modalTitle}>Welcome Back</Text>
              
              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Authenticating...</Text>
                </View>
              )}
              
              {message ? (
                <View
                  style={[
                    styles.messageContainer,
                    {
                      backgroundColor: message.includes('✅') || message.includes('successful')
                        ? 'rgba(56, 161, 105, 0.1)'
                        : 'rgba(229, 62, 62, 0.1)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      {
                        color: message.includes('✅') || message.includes('successful')
                          ? colors.success
                          : colors.danger,
                      },
                    ]}
                  >
                    {message}
                  </Text>
                </View>
              ) : null}

              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.input, styles.inputFocus]}
                  placeholder="Mobile Number (10-15 digits)"
                  placeholderTextColor={colors.textLight}
                  value={loginFormData.contactNumber}
                  onChangeText={(text) => handleLoginChange('contactNumber', text)}
                  keyboardType={Platform.OS === 'web' ? 'default' : 'phone-pad'}
                  maxLength={15}
                  autoFocus={true}
                  autoCapitalize="none"
                  editable={!loading}
                  {...(Platform.OS === 'web' ? {
                    onKeyDown: (e: any) => {
                      if (e.key === 'Enter') {
                        handleLoginSubmit();
                      }
                    },
                    autoComplete: 'tel',
                    inputMode: 'tel'
                  } : {
                    onSubmitEditing: () => {},
                    returnKeyType: 'next'
                  })}
                />
              </View>

              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.input, styles.inputFocus]}
                  placeholder="Password"
                  placeholderTextColor={colors.textLight}
                  value={loginFormData.password}
                  onChangeText={(text) => handleLoginChange('password', text)}
                  secureTextEntry
                  autoCapitalize="none"
                  editable={!loading}
                  {...(Platform.OS === 'web' ? {
                    onKeyDown: (e: any) => {
                      if (e.key === 'Enter') {
                        handleLoginSubmit();
                      }
                    },
                    autoComplete: 'current-password',
                    type: 'password'
                  } : {
                    onSubmitEditing: handleLoginSubmit,
                    returnKeyType: 'go'
                  })}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, loading && styles.buttonDisabled, { backgroundColor: colors.primary }]}
                onPress={handleLoginSubmit}
                disabled={loading}
                activeOpacity={0.8}
                onPressIn={() => animateButton(scaleAnim)}
              >
                <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                  <Text style={styles.submitButtonText}>
                    {loading ? 'Logging in...' : 'Login to Dashboard'}
                  </Text>
                </Animated.View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.switchLink} 
                onPress={switchToRegister}
                activeOpacity={0.7}
                disabled={loading}
              >
                <Text style={styles.switchLinkText}>Don't have an account? Register here</Text>
              </TouchableOpacity>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const renderRegisterModal = () => (
    <Modal
      visible={showRegisterModal}
      animationType="fade"
      transparent={true}
      onRequestClose={closeModals}
    >
      <TouchableWithoutFeedback onPress={closeModals}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View 
              style={[
                styles.modalContent,
                styles.registerModalContent,
                {
                  transform: [{
                    scale: fadeAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1]
                    })
                  }]
                }
              ]}
            >
              <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.white, borderRadius: isMobile ? 24 : 30 }]} />
              
              {loading && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>Registering...</Text>
                </View>
              )}
              
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModals}
                activeOpacity={0.7}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>

              <Text style={styles.modalTitle}>Create Account</Text>

              {message ? (
                <View
                  style={[
                    styles.messageContainer,
                    {
                      backgroundColor: message.includes('✅') || message.includes('successful')
                        ? 'rgba(56, 161, 105, 0.1)'
                        : 'rgba(229, 62, 62, 0.1)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      {
                        color: message.includes('✅') || message.includes('successful')
                          ? colors.success
                          : colors.danger,
                      },
                    ]}
                  >
                    {message}
                  </Text>
                </View>
              ) : null}

              <ScrollView 
                style={styles.registerScrollView}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.registerScrollContent}
              >
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, styles.inputFocus]}
                    placeholder="Username *"
                    placeholderTextColor={colors.textLight}
                    value={registerFormData.username}
                    onChangeText={(text) => handleRegisterChange('username', text)}
                    autoFocus={true}
                    autoCapitalize="none"
                    editable={!loading}
                    {...(Platform.OS === 'web' ? {
                      onKeyDown: (e: any) => {
                        if (e.key === 'Enter') {
                          handleRegisterSubmit();
                        }
                      },
                      autoComplete: 'username'
                    } : {
                      onSubmitEditing: () => {},
                      returnKeyType: 'next'
                    })}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, styles.inputFocus]}
                    placeholder="Mobile Number * (10-15 digits)"
                    placeholderTextColor={colors.textLight}
                    value={registerFormData.contactNumber}
                    onChangeText={(text) => handleRegisterChange('contactNumber', text)}
                    keyboardType={Platform.OS === 'web' ? 'default' : 'phone-pad'}
                    maxLength={15}
                    autoCapitalize="none"
                    editable={!loading}
                    {...(Platform.OS === 'web' ? {
                      onKeyDown: (e: any) => {
                        if (e.key === 'Enter') {
                          handleRegisterSubmit();
                        }
                      },
                      autoComplete: 'tel',
                      inputMode: 'tel'
                    } : {
                      onSubmitEditing: () => {},
                      returnKeyType: 'next'
                    })}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, styles.inputFocus]}
                    placeholder="Email (Optional)"
                    placeholderTextColor={colors.textLight}
                    value={registerFormData.email}
                    onChangeText={(text) => handleRegisterChange('email', text)}
                    keyboardType={Platform.OS === 'web' ? 'default' : 'email-address'}
                    autoCapitalize="none"
                    editable={!loading}
                    {...(Platform.OS === 'web' ? {
                      onKeyDown: (e: any) => {
                        if (e.key === 'Enter') {
                          handleRegisterSubmit();
                        }
                      },
                      autoComplete: 'email',
                      inputMode: 'email'
                    } : {
                      onSubmitEditing: () => {},
                      returnKeyType: 'next'
                    })}
                  />
                </View>

                <View style={styles.selectContainer}>
                  <Text style={styles.selectLabel}>Role *</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.roleButtonsContainer}
                  >
                    {(['user', 'client', 'owner'] as const).map((role) => (
                      <TouchableOpacity
                        key={role}
                        style={[
                          styles.roleButton,
                          registerFormData.role === role && styles.roleButtonActive,
                        ]}
                        onPress={() => handleRegisterChange('role', role)}
                        activeOpacity={0.7}
                        disabled={loading}
                      >
                        <Text
                          style={[
                            styles.roleButtonText,
                            registerFormData.role === role && styles.roleButtonTextActive,
                          ]}
                        >
                          {role === 'user' ? 'Worker' : role === 'client' ? 'Client' : 'Owner'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {registerFormData.role === 'client' && (
                  <View style={styles.inputWrapper}>
                    <TextInput
                      style={[styles.input, styles.inputFocus]}
                      placeholder="Business Name *"
                      placeholderTextColor={colors.textLight}
                      value={registerFormData.businessName}
                      onChangeText={(text) => handleRegisterChange('businessName', text)}
                      autoCapitalize="words"
                      editable={!loading}
                      {...(Platform.OS === 'web' ? {
                        onKeyDown: (e: any) => {
                          if (e.key === 'Enter') {
                            handleRegisterSubmit();
                          }
                        },
                        autoComplete: 'organization'
                      } : {
                        onSubmitEditing: () => {},
                        returnKeyType: 'next'
                      })}
                    />
                  </View>
                )}

                {registerFormData.role === 'owner' && (
                  <View style={styles.selectContainer}>
                    <Text style={styles.selectLabel}>Owner Level *</Text>
                    <View style={styles.selectWrapper}>
                      {(['standard', 'premium', 'enterprise'] as const).map((level) => (
                        <TouchableOpacity
                          key={level}
                          style={[
                            styles.levelButton,
                            registerFormData.ownerLevel === level && styles.levelButtonActive,
                          ]}
                          onPress={() => handleRegisterChange('ownerLevel', level)}
                          activeOpacity={0.7}
                          disabled={loading}
                        >
                          <Text
                            style={[
                              styles.levelButtonText,
                              registerFormData.ownerLevel === level && styles.levelButtonTextActive,
                            ]}
                          >
                            {level.charAt(0).toUpperCase() + level.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, styles.inputFocus]}
                    placeholder="Password * (Min 6 characters)"
                    placeholderTextColor={colors.textLight}
                    value={registerFormData.password}
                    onChangeText={(text) => handleRegisterChange('password', text)}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                    {...(Platform.OS === 'web' ? {
                      onKeyDown: (e: any) => {
                        if (e.key === 'Enter') {
                          handleRegisterSubmit();
                        }
                      },
                      autoComplete: 'new-password',
                      type: 'password'
                    } : {
                      onSubmitEditing: () => {},
                      returnKeyType: 'next'
                    })}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.input, styles.inputFocus]}
                    placeholder="Confirm Password *"
                    placeholderTextColor={colors.textLight}
                    value={registerFormData.confirmPassword}
                    onChangeText={(text) => handleRegisterChange('confirmPassword', text)}
                    secureTextEntry
                    autoCapitalize="none"
                    editable={!loading}
                    {...(Platform.OS === 'web' ? {
                      onKeyDown: (e: any) => {
                        if (e.key === 'Enter') {
                          handleRegisterSubmit();
                        }
                      },
                      autoComplete: 'new-password',
                      type: 'password'
                    } : {
                      onSubmitEditing: handleRegisterSubmit,
                      returnKeyType: 'go'
                    })}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, loading && styles.buttonDisabled, { backgroundColor: colors.primary }]}
                  onPress={handleRegisterSubmit}
                  disabled={loading}
                  activeOpacity={0.8}
                  onPressIn={() => animateButton(scaleAnim)}
                >
                  <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                    <Text style={styles.submitButtonText}>
                      {loading ? 'Registering...' : 'Create Account'}
                    </Text>
                  </Animated.View>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.switchLink} 
                  onPress={switchToLogin}
                  activeOpacity={0.7}
                  disabled={loading}
                >
                  <Text style={styles.switchLinkText}>
                    Already have an account? Login here
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {renderHeader()}
        {renderCarousel()}
        {renderMapSection()}
        {renderFeatures()}
        
        <View style={[styles.footer, { backgroundColor: colors.primary }]}>
          <Text style={styles.footerText}>© 2025 BTL Manager. All rights reserved.</Text>
        </View>
      </ScrollView>

      {renderLoginModal()}
      {renderRegisterModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: isMobile ? 15 : 40,
    paddingVertical: isMobile ? 10 : 20,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    elevation: 4,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    position: 'relative',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: isMobile ? 8 : 12,
  },
  logoIcon: {
    width: isMobile ? 36 : 48,
    height: isMobile ? 36 : 48,
    borderRadius: isMobile ? 10 : 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  logoIconText: {
    color: colors.primaryDark,
    fontSize: isMobile ? 14 : 20,
    fontWeight: 'bold',
  },
  logoText: {
    color: colors.white,
    fontSize: isMobile ? 14 : 22,
    fontWeight: '600',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  authButtons: {
    flexDirection: 'row',
    gap: isMobile ? 10 : 16,
    alignItems: 'center',
  },
  registerButton: {
    paddingHorizontal: isMobile ? 16 : 24,
    paddingVertical: isMobile ? 8 : 12,
    borderWidth: isMobile ? 2 : 2.5,
    borderColor: colors.secondary,
    borderRadius: isMobile ? 25 : 30,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
  },
  registerButtonText: {
    color: colors.secondaryLight,
    fontSize: isMobile ? 13 : 16,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  loginButton: {
    paddingHorizontal: isMobile ? 20 : 32,
    paddingVertical: isMobile ? 8 : 12,
    borderRadius: isMobile ? 25 : 30,
    elevation: 6,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginButtonText: {
    color: colors.primaryDark,
    fontSize: isMobile ? 13 : 16,
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
    letterSpacing: 0.5,
  },
  inputWrapper: {
    width: '100%',
    marginBottom: isMobile ? 12 : 16,
  },
  carouselContainer: {
    height: isMobile ? 400 : 700,
    marginTop: 0,
    position: 'relative',
  },
  slide: {
    width,
    height: '100%',
    position: 'relative',
  },
  slideImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  slideOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    padding: isMobile ? 20 : 40,
  },
  slideContent: {
    backgroundColor: 'rgba(1, 49, 31, 0.9)',
    padding: isMobile ? 25 : 50,
    borderRadius: isMobile ? 16 : 25,
    maxWidth: isMobile ? '95%' : 700,
    borderWidth: 2,
    borderColor: 'rgba(198, 170, 88, 0.5)',
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    elevation: 10,
  },
  slideTitle: {
    fontSize: isMobile ? 28 : 64,
    fontWeight: '200',
    color: colors.secondaryLight,
    marginBottom: isMobile ? 20 : 30,
    textAlign: 'center',
    letterSpacing: 0,
    lineHeight: isMobile ? 34 : 76,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  slideDescription: {
    fontSize: isMobile ? 18 : 36,
    color: colors.white,
    textAlign: 'center',
    lineHeight: isMobile ? 24 : 44,
    fontWeight: '300',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.5,
    paddingHorizontal: isMobile ? 10 : 0,
  },
  dotsContainer: {
    position: 'absolute',
    bottom: isMobile ? 20 : 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: isMobile ? 8 : 14,
    zIndex: 10,
  },
  dot: {
    width: isMobile ? 10 : 16,
    height: isMobile ? 10 : 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeDot: {
    backgroundColor: colors.secondaryLight,
    transform: [{ scale: 1.4 }],
    borderColor: colors.white,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  mapSection: {
    padding: isMobile ? 40 : 80,
    paddingHorizontal: isMobile ? 20 : 40,
    backgroundColor: colors.lightGrey,
  },
  mapSubtitle: {
    fontSize: isMobile ? 16 : 20,
    textAlign: 'center',
    color: colors.textLight,
    marginBottom: isMobile ? 20 : 30,
  },
  singleCardContainer: {
    backgroundColor: colors.white,
    borderRadius: isMobile ? 20 : 24,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  cardHeader: {
    padding: isMobile ? 20 : 25,
    backgroundColor: colors.primary,
    borderBottomWidth: 2,
    borderBottomColor: colors.secondary,
  },
  cardHeaderTitle: {
    fontSize: isMobile ? 22 : 28,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 5,
  },
  cardHeaderCount: {
    fontSize: isMobile ? 14 : 16,
    color: colors.secondaryLight,
  },
  mapContainerInsideCard: {
    height: isMobile ? 300 : 400,
    width: '100%',
    backgroundColor: colors.lightGrey,
  },
  mapInsideCard: {
    width: '100%',
    height: '100%',
  },
  vansListInsideCard: {
    maxHeight: isMobile ? 400 : 450,
    backgroundColor: colors.white,
  },
  vansListContentInsideCard: {
    paddingBottom: 10,
  },
  vanListItemInsideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: isMobile ? 15 : 18,
    paddingHorizontal: isMobile ? 15 : 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  vanListItemSelected: {
    backgroundColor: 'rgba(198, 170, 88, 0.1)',
    borderLeftWidth: 3,
    borderLeftColor: colors.secondary,
  },
  vanListIconContainerInsideCard: {
    marginRight: isMobile ? 12 : 16,
  },
  vanListIconInsideCard: {
    width: isMobile ? 50 : 55,
    height: isMobile ? 50 : 55,
    borderRadius: isMobile ? 25 : 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  vanListIconSelected: {
    borderWidth: 3,
    borderColor: colors.secondary,
    transform: [{ scale: 1.05 }],
  },
  vanListIconTextInsideCard: {
    fontSize: isMobile ? 24 : 26,
  },
  vanListInfoInsideCard: {
    flex: 1,
  },
  vanListNameInsideCard: {
    fontSize: isMobile ? 15 : 17,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  vanListNameSelected: {
    color: colors.secondary,
  },
  vanListAddressInsideCard: {
    fontSize: isMobile ? 11 : 13,
    color: colors.textLight,
    marginBottom: 5,
  },
  vanListStatusContainerInsideCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vanListStatusDotInsideCard: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  vanListStatusTextInsideCard: {
    fontSize: isMobile ? 11 : 13,
    color: colors.textLight,
  },
  vanListArrowInsideCard: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vanListArrowTextInsideCard: {
    fontSize: isMobile ? 24 : 26,
    color: colors.secondary,
    fontWeight: 'bold',
  },
  webMapFallback: {
    flex: 1,
    padding: isMobile ? 20 : 30,
    backgroundColor: colors.lightGrey,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: isMobile ? 300 : 400,
  },
  webMapText: {
    fontSize: isMobile ? 18 : 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 10,
  },
  webMapHint: {
    fontSize: isMobile ? 14 : 16,
    color: colors.textLight,
    textAlign: 'center',
  },
  markerContainer: {
    alignItems: 'center',
  },
  marker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  markerActive: {
    backgroundColor: colors.success,
  },
  markerBusy: {
    backgroundColor: colors.warning,
  },
  markerAvailable: {
    backgroundColor: colors.info,
  },
  markerText: {
    fontSize: 20,
  },
  callout: {
    padding: 10,
    minWidth: 200,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  calloutAddress: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 4,
  },
  calloutStatus: {
    fontSize: 12,
    marginBottom: 4,
  },
  calloutPhone: {
    fontSize: 12,
    color: colors.primary,
  },
  featuresSection: {
    padding: isMobile ? 40 : 100,
    paddingHorizontal: isMobile ? 15 : 40,
  },
  sectionTitle: {
    fontSize: isMobile ? 30 : 58,
    fontWeight: 'bold',
    marginBottom: isMobile ? 30 : 80,
    textAlign: 'center',
    letterSpacing: -1,
    lineHeight: isMobile ? 36 : 66,
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  featuresGridMobile: {
    gap: 30,
  },
  featuresGridDesktop: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
    maxWidth: 1200,
    alignSelf: 'center',
  },
  featureCardWrapper: {
    position: 'relative',
  },
  featureCard: {
    backgroundColor: colors.white,
    borderRadius: isMobile ? 20 : 24,
    borderWidth: 2,
    borderColor: colors.border,
    elevation: 8,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    overflow: 'hidden',
    width: isMobile ? width - 30 : 320,
  },
  featureImage: {
    width: '100%',
    height: isMobile ? 180 : 240,
    resizeMode: 'cover',
  },
  featureContent: {
    padding: isMobile ? 25 : 40,
    paddingHorizontal: isMobile ? 20 : 35,
  },
  featureTitle: {
    fontSize: isMobile ? 22 : 28,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: isMobile ? 12 : 20,
    letterSpacing: -0.5,
  },
  featureDescription: {
    fontSize: isMobile ? 14 : 18,
    color: colors.text,
    lineHeight: isMobile ? 20 : 26,
    fontWeight: '500',
  },
  footer: {
    padding: isMobile ? 25 : 60,
    paddingHorizontal: isMobile ? 15 : 40,
    alignItems: 'center',
  },
  footerText: {
    color: colors.white,
    fontSize: isMobile ? 13 : 17,
    opacity: 0.9,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: isMobile ? 10 : 20,
  },
  modalContent: {
    borderRadius: isMobile ? 24 : 30,
    padding: isMobile ? 30 : 40,
    paddingHorizontal: isMobile ? 25 : 40,
    width: '100%',
    maxWidth: 450,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    elevation: 15,
  },
  registerModalContent: {
    maxHeight: isMobile ? '85%' : '90%',
  },
  registerScrollView: {
    maxHeight: isMobile ? 500 : 600,
  },
  registerScrollContent: {
    paddingBottom: 20,
  },
  closeButton: {
    position: 'absolute',
    top: isMobile ? 12 : 16,
    right: isMobile ? 12 : 16,
    width: isMobile ? 36 : 40,
    height: isMobile ? 36 : 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    elevation: 4,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  closeButtonText: {
    fontSize: isMobile ? 20 : 24,
    color: colors.textLight,
    fontWeight: '600',
  },
  modalTitle: {
    fontSize: isMobile ? 24 : 32,
    fontWeight: '900',
    color: colors.primary,
    marginBottom: isMobile ? 20 : 30,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  messageContainer: {
    padding: isMobile ? 12 : 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  messageText: {
    fontSize: isMobile ? 14 : 16,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  input: {
    width: '100%',
    padding: isMobile ? 14 : 18,
    paddingHorizontal: isMobile ? 16 : 20,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: isMobile ? 12 : 14,
    fontSize: isMobile ? 16 : 17,
    backgroundColor: colors.background,
    color: colors.text,
    fontWeight: '500',
  },
  inputFocus: {
    borderColor: colors.primary,
  },
  selectContainer: {
    marginBottom: isMobile ? 12 : 16,
  },
  selectLabel: {
    fontSize: isMobile ? 14 : 16,
    color: colors.text,
    marginBottom: isMobile ? 8 : 10,
    fontWeight: '600',
  },
  selectWrapper: {
    flexDirection: 'row',
    gap: 12,
  },
  roleButtonsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  roleButton: {
    paddingHorizontal: isMobile ? 14 : 18,
    paddingVertical: isMobile ? 10 : 12,
    borderRadius: isMobile ? 8 : 10,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.border,
  },
  roleButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleButtonText: {
    fontSize: isMobile ? 13 : 15,
    color: colors.text,
    fontWeight: '600',
  },
  roleButtonTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  levelButton: {
    flex: 1,
    paddingHorizontal: isMobile ? 12 : 16,
    paddingVertical: isMobile ? 10 : 12,
    borderRadius: isMobile ? 8 : 10,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  levelButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  levelButtonText: {
    fontSize: isMobile ? 13 : 15,
    color: colors.text,
    fontWeight: '600',
  },
  levelButtonTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  submitButton: {
    width: '100%',
    padding: isMobile ? 14 : 18,
    borderRadius: isMobile ? 12 : 16,
    marginTop: isMobile ? 16 : 24,
    elevation: 4,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.textLight,
    opacity: 0.7,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: isMobile ? 15 : 18,
    fontWeight: '800',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  switchLink: {
    marginTop: isMobile ? 16 : 24,
    alignItems: 'center',
  },
  switchLinkText: {
    color: colors.primary,
    fontSize: isMobile ? 13 : 16,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    borderRadius: isMobile ? 24 : 30,
  },
  loadingText: {
    marginTop: 15,
    fontSize: isMobile ? 14 : 16,
    color: colors.primary,
    fontWeight: '600',
  },
  statusActive: {
    backgroundColor: colors.success,
  },
  statusBusy: {
    backgroundColor: colors.warning,
  },
  statusAvailable: {
    backgroundColor: colors.info,
  },
  vanIconActive: {
    backgroundColor: 'rgba(56, 161, 105, 0.1)',
    borderColor: colors.success,
  },
  vanIconBusy: {
    backgroundColor: 'rgba(214, 158, 46, 0.1)',
    borderColor: colors.warning,
  },
  vanIconAvailable: {
    backgroundColor: 'rgba(49, 130, 206, 0.1)',
    borderColor: colors.info,
  },
});

export default LoginPage;