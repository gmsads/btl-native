import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image as RNImage,
  Modal,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import api from './utils/api';

// Types based on your backend
interface LocationType {
  address?: string;
  type?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  lat?: number;
  lng?: number;
}

interface ImageType {
  _id?: string;
  id?: string;
  url: string;
  public_id?: string;
  caption?: string;
  takenAt?: string;
  createdAt?: string;
  locationAddress?: string;
  location?: LocationType;
  latitude?: number;
  longitude?: number;
  simpleAddress?: string;
  source?: string;
  originalName?: string;
  path?: string;
}

interface MeterReadingType {
  _id?: string;
  date: string;
  dayNumber: number;
  startReading: number;
  endReading: number;
  unit: string;
  location: LocationType;
  recordedBy: string;
}

interface ServiceType {
  _id: string;
  businessName: string;
  ownerName?: string;
  description: string;
  contactNumber: string;
  serviceType?: string;
  customServiceType?: string;
  services?: Array<{
    serviceType: string;
    quantity: number;
    customServiceType?: string;
    location: LocationType;
    status: string;
  }>;
  totalQuantity?: number;
  quantity?: number;
  startDate: string;
  endDate?: string;
  completionDate?: string;
  status: string;
  images?: ImageType[];
  meterReadings?: MeterReadingType[];
  location?: LocationType;
  primaryLocation?: LocationType;
  createdBy: {
    _id: string;
    username: string;
    email?: string;
    businessName?: string;
  };
  assignedTo?: {
    _id: string;
    username: string;
    email?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface UserType {
  _id: string;
  username: string;
  businessName?: string;
  role: string;
  email?: string;
  contactNumber?: string;
}

interface ClientDashboardProps {
  user?: UserType;
  onLogout?: () => void;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Dark Blue Theme Colors
const colors = {
  primary: '#01311F',
  primaryLight: '#1a4731',
  primaryDark: '#001a0f',
  secondary: '#C6AA58',
  secondaryLight: '#d4b96a',
  secondaryDark: '#b8994a',
  // DARK BLUE THEME
  darkBlue: '#1E3A8A',      // Main Dark Blue
  darkBlueLight: '#2563EB',  // Lighter variant
  darkBlueDark: '#172554',   // Darker variant
  darkBlueMuted: '#3B82F6',  // Muted blue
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
};

const ClientDashboard: React.FC<ClientDashboardProps> = ({ user, onLogout }) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'my-services'>('my-services');
  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [logoutLoading, setLogoutLoading] = useState<boolean>(false);

  // States for image viewing
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [showImageModal, setShowImageModal] = useState<boolean>(false);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  // Load user from props or AsyncStorage
  useEffect(() => {
    const loadUser = async () => {
      if (user && user._id) {
        console.log('✅ User loaded from props:', user);
        setCurrentUser(user);
      } else {
        // Try to load from storage
        try {
          const userData = await AsyncStorage.getItem('user_data');
          if (userData) {
            const parsedUser = JSON.parse(userData);
            console.log('✅ User loaded from storage:', parsedUser);
            setCurrentUser(parsedUser);
          } else {
            console.log('❌ No user data found');
            Alert.alert('Session Expired', 'Please login again.', [
              { text: 'OK', onPress: handleLogout }
            ]);
          }
        } catch (error) {
          console.error('Error loading user:', error);
          Alert.alert('Error', 'Failed to load user data');
        }
      }
    };
    
    loadUser();
  }, [user]);

  // Fetch services when currentUser changes
  useEffect(() => {
    if (currentUser && currentUser._id) {
      console.log('🔄 CurrentUser changed, fetching services...');
      fetchMyServices();
    }
  }, [currentUser]);

  // Handle logout - FIXED: Properly clears storage and navigates
  const handleLogout = async () => {
    // For web
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to logout?')) {
        setLogoutLoading(true);
        try {
          // Clear local storage
          localStorage.clear();
          sessionStorage.clear();
          
          // Clear AsyncStorage (works on web too)
          await AsyncStorage.multiRemove([
            'userToken',
            'auth_token',
            'user_data',
            'is_authenticated',
          ]);
          
          // Call logout API
          await api.auth.logout();
          
          // Force redirect to login
          window.location.href = '/login';
        } catch (error) {
          console.error('Logout error:', error);
          window.location.href = '/login';
        } finally {
          setLogoutLoading(false);
        }
      }
    } else {
      // For mobile
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Logout',
            style: 'destructive',
            onPress: async () => {
              setLogoutLoading(true);
              try {
                // Clear AsyncStorage
                await AsyncStorage.multiRemove([
                  'userToken',
                  'auth_token',
                  'user_data',
                  'is_authenticated',
                ]);
                
                // Call logout API
                await api.auth.logout();
                
                // Navigate to login
                router.replace('/login');
              } catch (error) {
                console.error('Logout error:', error);
                // Even if error, try to navigate
                router.replace('/login');
              } finally {
                setLogoutLoading(false);
              }
            }
          }
        ]
      );
    }
  };

  const fetchMyServices = async (): Promise<void> => {
    if (!currentUser || !currentUser._id) {
      console.log('Cannot fetch services: No user data');
      return;
    }

    setLoading(true);
    try {
      console.log('📱 Fetching services for user:', {
        id: currentUser._id,
        username: currentUser.username,
        role: currentUser.role,
        businessName: currentUser.businessName
      });
      
      const response = await api.services.getMyServices();
      console.log('📥 Services response:', JSON.stringify(response, null, 2));
      
      if (response && response.success) {
        let servicesData: ServiceType[] = [];
        
        if (response.services && Array.isArray(response.services)) {
          servicesData = response.services;
          console.log(`✅ Found ${servicesData.length} services directly in response.services`);
        } else if (response.data && response.data.services && Array.isArray(response.data.services)) {
          servicesData = response.data.services;
          console.log(`✅ Found ${servicesData.length} services in response.data.services`);
        } else if (Array.isArray(response)) {
          servicesData = response;
          console.log(`✅ Found ${servicesData.length} services in array response`);
        }
        
        setServices(servicesData);
        
        if (servicesData.length === 0) {
          if (currentUser.role === 'client' && !currentUser.businessName) {
            setMessage('No business name associated with your account. Please contact admin.');
          } else if (currentUser.role === 'client') {
            setMessage(`No services found for business: ${currentUser.businessName}`);
          } else {
            setMessage('No services found. Create your first service!');
          }
        } else if (response.message) {
          setMessage(response.message);
        }
      } else {
        setServices([]);
        const errorMsg = response?.message || 'Failed to fetch services';
        setMessage(errorMsg);
        console.error('API returned error:', errorMsg);
      }
    } catch (error: any) {
      console.error('❌ Error fetching services:', error);
      setMessage('Error fetching services: ' + (error.message || 'Unknown error'));
      Alert.alert('Error', 'Failed to fetch services. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const getImageProgress = (service: ServiceType) => {
    const imageCount = service.images?.length || 0;
    const totalQuantity = service.totalQuantity || service.quantity || 0;
    
    return {
      current: imageCount,
      total: totalQuantity,
      progress: totalQuantity > 0 ? (imageCount / totalQuantity) * 100 : 0,
      isComplete: totalQuantity > 0 && imageCount >= totalQuantity,
    };
  };

  const getMeterReadingProgress = (service: ServiceType) => {
    const readings = service.meterReadings || [];
    const totalDays = calculateDuration(service.startDate, service.endDate);

    const totalDistance = readings.reduce((sum, reading) => {
      return sum + (reading.endReading - reading.startReading);
    }, 0);

    return {
      readingsCount: readings.length,
      totalDays: totalDays,
      totalDistance: totalDistance,
      progress: totalDays > 0 ? (readings.length / totalDays) * 100 : 0,
      isComplete: totalDays > 0 && readings.length >= totalDays,
    };
  };

  const getServiceStatus = (service: ServiceType): string => {
    const uploadedCount = service.images?.length || 0;
    const totalQuantity = service.totalQuantity || service.quantity || 0;
    
    if (totalQuantity > 0 && uploadedCount >= totalQuantity) {
      return 'completed';
    }
    
    return service.status || 'pending';
  };

  const handleViewImages = (service: ServiceType): void => {
    if (!service.images || service.images.length === 0) {
      Alert.alert('No Images', 'This service has no images yet.');
      return;
    }
    setSelectedService(service);
    setCurrentImageIndex(0);
    setShowImageModal(true);
  };

  const nextImage = (): void => {
    if (selectedService && selectedService.images) {
      setCurrentImageIndex((prevIndex) =>
        prevIndex === selectedService.images!.length - 1 ? 0 : prevIndex + 1
      );
    }
  };

  const prevImage = (): void => {
    if (selectedService && selectedService.images) {
      setCurrentImageIndex((prevIndex) =>
        prevIndex === 0 ? selectedService.images!.length - 1 : prevIndex - 1
      );
    }
  };

  const closeImageModal = (): void => {
    setShowImageModal(false);
    setSelectedService(null);
    setCurrentImageIndex(0);
  };

  const calculateDuration = (startDate?: string, endDate?: string): number => {
    if (!startDate) return 0;
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date();
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(1, days);
  };

  const getLocationDisplay = (service: ServiceType): string => {
    const location = service.primaryLocation || service.location;
    if (location?.address) {
      return location.address;
    }
    if (service.services && service.services.length > 0 && service.services[0]?.location?.address) {
      return service.services[0].location.address;
    }
    return 'Location not specified';
  };

  const getImageLocation = (image: ImageType): string => {
    if (image.locationAddress) {
      return image.locationAddress;
    }
    if (image.simpleAddress) {
      return image.simpleAddress;
    }
    if (image.location?.address) {
      return image.location.address;
    }
    if (image.latitude && image.longitude) {
      return `GPS: ${image.latitude.toFixed(6)}, ${image.longitude.toFixed(6)}`;
    }
    if (image.location?.coordinates?.lat && image.location?.coordinates?.lng) {
      return `GPS: ${image.location.coordinates.lat.toFixed(6)}, ${image.location.coordinates.lng.toFixed(6)}`;
    }
    if (image.location?.lat && image.location?.lng) {
      return `GPS: ${image.location.lat.toFixed(6)}, ${image.location.lng.toFixed(6)}`;
    }
    return 'Location data not available';
  };

  const openInGoogleMaps = (image: ImageType): void => {
    let lat, lng;
    
    if (image.latitude && image.longitude) {
      lat = image.latitude;
      lng = image.longitude;
    } else if (image.location?.coordinates?.lat && image.location?.coordinates?.lng) {
      lat = image.location.coordinates.lat;
      lng = image.location.coordinates.lng;
    } else if (image.location?.lat && image.location?.lng) {
      lat = image.location.lat;
      lng = image.location.lng;
    }
    
    if (lat && lng) {
      const url = `https://www.google.com/maps?q=${lat},${lng}`;
      Alert.alert('Open Maps', `Opening maps at coordinates: ${lat}, ${lng}`);
    } else {
      Alert.alert('No Location', 'GPS coordinates not available for this image.');
    }
  };

  const getStatusColor = (service: ServiceType): string => {
    const actualStatus = getServiceStatus(service);
    switch (actualStatus) {
      case 'active':
        return colors.success;
      case 'pending':
        return colors.warning;
      case 'completed':
        return colors.info;
      default:
        return colors.darkBlue;
    }
  };

  const getStatusIcon = (service: ServiceType): string => {
    const actualStatus = getServiceStatus(service);
    switch (actualStatus) {
      case 'active':
        return '🟢';
      case 'pending':
        return '🟡';
      case 'completed':
        return '🔵';
      default:
        return '⚪';
    }
  };

  const getServiceTypeDisplay = (service: ServiceType): string => {
    if (service.services && service.services.length > 0) {
      const types = service.services.map(s => {
        if (s.serviceType === 'other' && s.customServiceType) {
          return s.customServiceType;
        }
        return s.serviceType.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      });
      return types.join(', ');
    }
    
    if (service.serviceType) {
      if (service.serviceType === 'other' && service.customServiceType) {
        return service.customServiceType;
      }
      return service.serviceType.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
    return 'Not specified';
  };

  const getTotalQuantity = (service: ServiceType): number => {
    if (service.totalQuantity) return service.totalQuantity;
    if (service.quantity) return service.quantity;
    if (service.services) {
      return service.services.reduce((sum, s) => sum + (s.quantity || 0), 0);
    }
    return 0;
  };

  const renderServiceCard = ({ item: service }: { item: ServiceType }) => {
    const imageProgress = getImageProgress(service);
    const meterProgress = getMeterReadingProgress(service);
    const actualStatus = getServiceStatus(service);
    const duration = calculateDuration(service.startDate, service.endDate);
    const totalQuantity = getTotalQuantity(service);
    const serviceTypeDisplay = getServiceTypeDisplay(service);

    return (
      <View style={[styles.card, { borderLeftColor: colors.darkBlue }]}>
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderContent}>
            <Text style={[styles.businessName, { color: colors.darkBlue }]}>{service.businessName}</Text>
            <View style={styles.statusContainer}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(service) },
                ]}
              >
                <Text style={styles.statusText}>
                  {getStatusIcon(service)} {actualStatus.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Progress Bars */}
        <View style={styles.progressSection}>
          {/* Image Progress */}
          <View style={styles.progressItem}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>📷 Images</Text>
              <Text
                style={[
                  styles.progressCount,
                  imageProgress.isComplete && styles.completedText,
                ]}
              >
                {imageProgress.current}/{imageProgress.total}
                {imageProgress.isComplete && ' ✅'}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(imageProgress.progress, 100)}%`,
                    backgroundColor: imageProgress.isComplete
                      ? colors.success
                      : imageProgress.progress >= 75
                      ? colors.darkBlueMuted
                      : imageProgress.progress >= 50
                      ? colors.darkBlueLight
                      : colors.darkBlue,
                  },
                ]}
              />
            </View>
          </View>

          {/* Meter Reading Progress */}
          {meterProgress.totalDays > 0 && (
            <View style={styles.progressItem}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>🚗 Distance</Text>
                <Text
                  style={[
                    styles.progressCount,
                    meterProgress.isComplete && styles.completedText,
                  ]}
                >
                  {meterProgress.readingsCount}/{meterProgress.totalDays} days
                  {meterProgress.isComplete && ' ✅'}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(meterProgress.progress, 100)}%`,
                      backgroundColor: meterProgress.isComplete
                        ? colors.success
                        : meterProgress.progress >= 75
                        ? colors.darkBlueMuted
                        : meterProgress.progress >= 50
                        ? colors.darkBlueLight
                        : colors.darkBlue,
                    },
                  ]}
                />
              </View>
              <View style={styles.progressFooter}>
                <Text style={styles.progressFooterText}>
                  Total: {meterProgress.totalDistance.toFixed(2)} km
                </Text>
                <Text style={styles.progressFooterText}>
                  {Math.round(meterProgress.progress)}% complete
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[
              styles.viewImagesButton,
              { backgroundColor: colors.darkBlue },
              (!service.images || service.images.length === 0) && styles.disabledButton,
            ]}
            onPress={() => handleViewImages(service)}
            disabled={!service.images || service.images.length === 0}
          >
            <Text style={styles.buttonText}>
              📷 View Images ({service.images?.length || 0})
            </Text>
          </TouchableOpacity>
          
          {meterProgress.readingsCount > 0 && (
            <View style={[styles.distanceBadge, { borderColor: `${colors.darkBlue}30`, backgroundColor: `${colors.darkBlue}10` }]}>
              <Text style={[styles.distanceText, { color: colors.darkBlue }]}>
                🚗 {meterProgress.totalDistance.toFixed(2)} km
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        {service.description && (
          <View style={[styles.descriptionContainer, { borderLeftColor: colors.darkBlue }]}>
            <Text style={[styles.descriptionLabel, { color: colors.darkBlue }]}>📝 Description</Text>
            <Text style={styles.descriptionText}>{service.description}</Text>
          </View>
        )}

        {/* Service Details Grid */}
        <View style={styles.gridContainer}>
          <View style={[styles.gridItem, { borderColor: colors.border }]}>
            <Text style={[styles.gridLabel, { color: colors.darkBlue }]}>📦 QUANTITY</Text>
            <Text style={[styles.gridValue, { color: colors.darkBlue }]}>{totalQuantity}</Text>
          </View>

          <View style={[styles.gridItem, { borderColor: colors.border }]}>
            <Text style={[styles.gridLabel, { color: colors.darkBlue }]}>⏱️ DURATION</Text>
            <Text style={[styles.gridValue, { color: colors.darkBlue }]}>{duration} days</Text>
          </View>
        </View>

        {/* Location */}
        <View style={[styles.locationContainer, { borderColor: colors.border }]}>
          <Text style={[styles.locationLabel, { color: colors.darkBlue }]}>📍 LOCATION</Text>
          <Text style={styles.locationText}>{getLocationDisplay(service)}</Text>
        </View>

        {/* Dates Section */}
        <View style={styles.gridContainer}>
          <View style={[styles.gridItem, { borderColor: colors.border }]}>
            <Text style={[styles.gridLabel, { color: colors.darkBlue }]}>🚀 START DATE</Text>
            <Text style={styles.dateValue}>
              {service.startDate
                ? new Date(service.startDate).toLocaleDateString()
                : 'N/A'}
            </Text>
          </View>

          <View style={[styles.gridItem, { borderColor: colors.border }]}>
            <Text style={[styles.gridLabel, { color: colors.darkBlue }]}>📦 END DATE</Text>
            <Text style={styles.dateValue}>
              {service.endDate
                ? new Date(service.endDate).toLocaleDateString()
                : 'In Progress'}
            </Text>
          </View>
        </View>

        {/* Service Type */}
        <View style={[styles.serviceTypeContainer, { backgroundColor: colors.darkBlue }]}>
          <Text style={styles.serviceTypeLabel}>🛠️ SERVICE TYPE</Text>
          <Text style={styles.serviceTypeValue}>{serviceTypeDisplay}</Text>
        </View>
      </View>
    );
  };

  const renderMyServices = () => (
    <View style={styles.tabContent}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>
          📋 My Services ({services.length})
        </Text>
        <TouchableOpacity style={[styles.refreshButton, { backgroundColor: colors.darkBlue }]} onPress={fetchMyServices}>
          <Text style={styles.refreshButtonText}>🔄 Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.darkBlue} />
          <Text style={styles.loadingText}>Loading services...</Text>
        </View>
      ) : services.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={[styles.emptyTitle, { color: colors.darkBlue }]}>No Services Yet</Text>
          <Text style={styles.emptyText}>
            {currentUser?.role === 'client' 
              ? `No services found for business: ${currentUser?.businessName || 'Your Business'}`
              : 'Your services will appear here once they are created.'}
          </Text>
          <Text style={styles.emptySubtext}>
            {currentUser?.role === 'client' 
              ? 'Please contact your service provider to create services for your business.'
              : 'Click the + button to create a new service.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={services}
          keyExtractor={(item) => item._id}
          renderItem={renderServiceCard}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          scrollEnabled={false}
        />
      )}
    </View>
  );

  // Show loading if user is not available
  if (!currentUser || !currentUser._id) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.darkBlue} />
        <Text style={styles.loadingText}>Loading user data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.darkBlue} />

      {/* Image Modal */}
      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={closeImageModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.darkBlue }]}
              onPress={closeImageModal}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>

            {selectedService &&
              selectedService.images &&
              selectedService.images.length > 0 && (
                <>
                  {selectedService.images.length > 1 && (
                    <TouchableOpacity
                      style={[styles.navButton, styles.prevButton, { backgroundColor: colors.darkBlue }]}
                      onPress={prevImage}
                    >
                      <Text style={styles.navButtonText}>‹</Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.imageContainer}>
                    <RNImage
                      source={{ uri: selectedService.images[currentImageIndex].url || selectedService.images[currentImageIndex].path }}
                      style={styles.modalImage}
                      resizeMode="contain"
                      onError={() => {
                        Alert.alert('Error', 'Failed to load image');
                      }}
                    />

                    <TouchableOpacity
                      style={[styles.locationBubble, { backgroundColor: `${colors.darkBlue}CC` }]}
                      onPress={() =>
                        openInGoogleMaps(selectedService.images![currentImageIndex])
                      }
                    >
                      <Text style={styles.locationBubbleText}>
                        📍 {getImageLocation(selectedService.images![currentImageIndex])}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {selectedService.images.length > 1 && (
                    <TouchableOpacity
                      style={[styles.navButton, styles.nextButton, { backgroundColor: colors.darkBlue }]}
                      onPress={nextImage}
                    >
                      <Text style={styles.navButtonText}>›</Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.imageInfoContainer}>
                    <Text style={styles.imageCounter}>
                      Image {currentImageIndex + 1} of {selectedService.images.length}
                    </Text>
                    <Text style={styles.imageCaption}>
                      <Text style={styles.imageCaptionLabel}>Caption:</Text>{' '}
                      {selectedService.images[currentImageIndex].caption || 'No caption'}
                    </Text>
                    <Text style={styles.imageDate}>
                      <Text style={styles.imageDateLabel}>Date:</Text>{' '}
                      {new Date(
                        selectedService.images[currentImageIndex].takenAt ||
                          selectedService.images[currentImageIndex].createdAt ||
                          Date.now()
                      ).toLocaleString()}
                    </Text>
                    <View style={styles.modalProgressContainer}>
                      <Text style={styles.modalProgressText}>
                        Progress: {selectedService.images.length}/{getTotalQuantity(selectedService)} images
                      </Text>
                      <View style={styles.modalProgressBar}>
                        <View
                          style={[
                            styles.modalProgressFill,
                            {
                              width: `${getImageProgress(selectedService).progress}%`,
                              backgroundColor: colors.success,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                </>
              )}
          </View>
        </View>
      </Modal>

      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.darkBlue }]}>
        <View>
          <Text style={styles.headerTitle}>🏢 Client Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            Welcome, {currentUser?.username || 'User'} • {currentUser?.businessName || 'No Business'}
          </Text>
          <Text style={styles.headerRole}>
            Role: {currentUser?.role?.toUpperCase() || 'Unknown'}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
          disabled={logoutLoading}
          activeOpacity={0.7}
        >
          {logoutLoading ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.logoutButtonText}>🚪 Logout</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Message Alert */}
      {message !== '' && (
        <View
          style={[
            styles.messageContainer,
            message.includes('success') || message.includes('✅')
              ? styles.successMessage
              : styles.errorMessage,
          ]}
        >
          <Text style={styles.messageText}>{message}</Text>
          <TouchableOpacity onPress={() => setMessage('')}>
            <Text style={styles.messageClose}>×</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'my-services' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
          ]}
          onPress={() => setActiveTab('my-services')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'my-services' && { color: colors.white },
            ]}
          >
            📋 My Services
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'my-services' && renderMyServices()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.darkBlue,
    padding: 20,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: colors.white,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    marginBottom: 2,
  },
  headerRole: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    minWidth: 80,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  messageContainer: {
    margin: 16,
    padding: 14,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  successMessage: {
    backgroundColor: `${colors.success}20`,
    borderWidth: 1,
    borderColor: `${colors.success}30`,
  },
  errorMessage: {
    backgroundColor: `${colors.danger}20`,
    borderWidth: 1,
    borderColor: `${colors.danger}30`,
  },
  messageText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  messageClose: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.white,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.darkBlue,
  },
  activeTab: {
    backgroundColor: colors.darkBlue,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.darkBlue,
  },
  activeTabText: {
    color: colors.white,
  },
  contentContainer: {
    flex: 1,
    padding: 16,
  },
  tabContent: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.darkBlue,
  },
  refreshButton: {
    backgroundColor: colors.darkBlue,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textLight,
    fontSize: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 20,
    opacity: 0.7,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.darkBlue,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 15,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'center',
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: colors.darkBlue,
  },
  cardHeader: {
    marginBottom: 12,
  },
  cardHeaderContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  businessName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: colors.darkBlue,
    flex: 1,
    marginRight: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: colors.white,
  },
  progressSection: {
    marginBottom: 12,
  },
  progressItem: {
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    color: colors.textLight,
    fontWeight: '600',
  },
  progressCount: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.darkBlue,
  },
  completedText: {
    color: colors.success,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressFooterText: {
    fontSize: 10,
    color: colors.textLight,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  viewImagesButton: {
    flex: 1,
    backgroundColor: colors.darkBlue,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: colors.textLight,
    opacity: 0.7,
  },
  buttonText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600',
  },
  distanceBadge: {
    flex: 1,
    backgroundColor: `${colors.darkBlue}10`,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: `${colors.darkBlue}30`,
    alignItems: 'center',
  },
  distanceText: {
    color: colors.darkBlue,
    fontSize: 11,
    fontWeight: '600',
  },
  descriptionContainer: {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.darkBlue,
    marginBottom: 12,
  },
  descriptionLabel: {
    fontSize: 11,
    color: colors.darkBlue,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  descriptionText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  gridContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  gridItem: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridLabel: {
    fontSize: 10,
    color: colors.darkBlue,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  gridValue: {
    fontSize: 14,
    color: colors.darkBlue,
    fontWeight: 'bold',
  },
  locationContainer: {
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  locationLabel: {
    fontSize: 10,
    color: colors.darkBlue,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  locationText: {
    fontSize: 12,
    color: colors.text,
  },
  dateValue: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
  serviceTypeContainer: {
    backgroundColor: colors.darkBlue,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  serviceTypeLabel: {
    fontSize: 10,
    color: colors.white,
    fontWeight: 'bold',
    marginBottom: 4,
    opacity: 0.9,
  },
  serviceTypeValue: {
    fontSize: 13,
    color: colors.white,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: screenWidth,
    height: screenHeight,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: colors.darkBlue,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001,
  },
  closeButtonText: {
    color: colors.white,
    fontSize: 18,
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -25 }],
    backgroundColor: colors.darkBlue,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1001,
  },
  prevButton: {
    left: 20,
  },
  nextButton: {
    right: 20,
  },
  navButtonText: {
    color: colors.white,
    fontSize: 30,
    fontWeight: 'bold',
  },
  imageContainer: {
    width: screenWidth,
    height: screenHeight * 0.6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: screenWidth - 40,
    height: screenHeight * 0.5,
  },
  locationBubble: {
    backgroundColor: `${colors.darkBlue}CC`,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  locationBubbleText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  imageInfoContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    width: screenWidth - 40,
    marginTop: 15,
  },
  imageCounter: {
    color: colors.white,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  imageCaption: {
    color: colors.white,
    fontSize: 12,
    marginBottom: 6,
    textAlign: 'center',
  },
  imageCaptionLabel: {
    fontWeight: 'bold',
  },
  imageDate: {
    color: colors.white,
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  imageDateLabel: {
    fontWeight: 'bold',
  },
  modalProgressContainer: {
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  modalProgressText: {
    color: colors.white,
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '600',
  },
  modalProgressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  modalProgressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 3,
  },
});

export default ClientDashboard;