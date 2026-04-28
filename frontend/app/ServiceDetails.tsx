// app/ServiceDetails.tsx - COMPLETE FIXED VERSION WITH PDF EXPORT
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import ImageUpload from './ImageUpload';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import the Service type and api from your API file
import api, { Service } from './utils/api';

// Define User type
interface User {
  _id: string;
  username: string;
  email: string;
  role: 'admin' | 'user' | 'client' | 'owner';
  contactNumber?: string;
  businessName?: string;
  createdAt: string;
  ownerLevel?: 'standard' | 'premium' | 'enterprise';
  name?: string;
}

// Types
interface Coordinates {
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
}

interface Location {
  type: string;
  coordinates: Coordinates;
  address: string;
}

// Define ServiceImage type to MATCH ImageUpload.tsx EXACTLY
interface ServiceImage {
  _id?: string;
  id?: string;
  url: string;
  path?: string;
  caption?: string;
  latitude?: number;
  longitude?: number;
  simpleAddress?: string;
  locationAddress?: string;
  takenAt?: string;
  public_id?: string;
  location?: {
    lat?: number;
    lng?: number;
    address?: string;
  };
}

// Define MeterReading type that matches API
interface MeterReading {
  _id?: string;
  date: string;
  dayNumber: number;
  startReading: number;
  endReading: number;
  unit: string;
  location: {
    type: 'automatic' | 'manual';
    coordinates: {
      lat: number;
      lng: number;
    };
    address: string;
  };
  recordedBy: string;
}

// Create a compatible ServiceDetailsService type by extending Service
type ServiceDetailsService = Omit<Service, 'images' | 'meterReadings'> & {
  images?: ServiceImage[];
  meterReadings?: MeterReading[];
};

// Update ServiceDetailsProps interface
interface ServiceDetailsProps {
  service: ServiceDetailsService;
  onBack: () => void;
  onUpdate: () => void;
}

// Color palette
const colors = {
  primary: '#01311F',
  secondary: '#C6AA58',
  background: '#F3F2ED',
  white: '#ffffff',
  border: '#e9ecef',
  text: '#2d3748',
  textLight: '#718096',
  success: '#38a169',
  warning: '#d69e2e',
  info: '#3182ce',
  danger: '#e53e3e',
  lightGrey: '#f7fafc',
  purple: '#805ad5',
  darkRed: '#991b1b'
};

const ServiceDetails: React.FC<ServiceDetailsProps> = ({ service, onBack, onUpdate }) => {
  const [currentService, setCurrentService] = useState<ServiceDetailsService>(service);
  const [activeSection, setActiveSection] = useState<'details' | 'images' | 'meter-readings'>('details');
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);
  const [showAddReading, setShowAddReading] = useState(false);
  const [meterReadings, setMeterReadings] = useState<MeterReading[]>([]);
  const [newReading, setNewReading] = useState({
    startReading: '',
    endReading: ''
  });

  const [windowWidth, setWindowWidth] = useState(Dimensions.get('window').width);
  const isMobile = windowWidth < 768;

  useEffect(() => {
    const updateDimensions = () => {
      setWindowWidth(Dimensions.get('window').width);
    };

    const subscription = Dimensions.addEventListener('change', updateDimensions);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (currentService.meterReadings) {
      setMeterReadings(currentService.meterReadings);
    }
  }, [currentService]);

  const calculateDuration = (): number => {
    if (!currentService.startDate || !currentService.endDate) return 0;
    const start = new Date(currentService.startDate);
    const end = new Date(currentService.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const getServiceImages = (): ServiceImage[] => {
    if (!currentService.images) return [];
    return currentService.images;
  };

  const getImageUrls = (): string[] => {
    const serviceImages = getServiceImages();
    return serviceImages.map(img => img.url);
  };

  const getServiceStatus = (service: ServiceDetailsService): string => {
    const uploadedCount = getImageUrls().length;
    const totalQuantity = service.quantity || 0;
    
    if (totalQuantity > 0 && uploadedCount >= totalQuantity) {
      return 'completed';
    }
    
    return service.status || 'pending';
  };

  // Function to get status color for all status values
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active':
        return colors.success;
      case 'pending':
        return colors.warning;
      case 'completed':
        return colors.info;
      case 'assigned':
        return colors.purple;
      case 'cancelled':
        return colors.danger;
      default:
        return colors.textLight;
    }
  };

  // Function to extract GPS data from image in all possible formats
  const getImageLocation = (image: ServiceImage): string => {
    // Check all possible locations where GPS data could be stored
    
    // 1. Check simpleAddress (from reverse geocoding)
    if (image.simpleAddress && image.simpleAddress !== 'Getting location...' && image.simpleAddress !== 'No GPS data') {
      return image.simpleAddress;
    }
    
    // 2. Check locationAddress
    if (image.locationAddress && image.locationAddress !== '') {
      return image.locationAddress;
    }
    
    // 3. Check location object with address
    if (image.location?.address && image.location.address !== '') {
      return image.location.address;
    }
    
    // 4. If we have coordinates but no address, format them
    if (image.latitude && image.longitude) {
      return `📍 ${image.latitude.toFixed(6)}, ${image.longitude.toFixed(6)}`;
    }
    
    // 5. Check location object with lat/lng
    if (image.location?.lat && image.location?.lng) {
      return `📍 ${image.location.lat.toFixed(6)}, ${image.location.lng.toFixed(6)}`;
    }
    
    return 'No location data';
  };

  // Function to check if image has GPS data
  const hasGPSData = (image: ServiceImage): boolean => {
    return !!(
      image.latitude ||
      image.longitude ||
      image.location?.lat ||
      image.location?.lng ||
      (image.simpleAddress && image.simpleAddress !== 'No GPS data' && image.simpleAddress !== 'Getting location...') ||
      (image.locationAddress && image.locationAddress !== '') ||
      (image.location?.address && image.location.address !== '')
    );
  };

  // Function to get coordinates for display
  const getImageCoordinates = (image: ServiceImage): string => {
    const lat = image.latitude || image.location?.lat;
    const lng = image.longitude || image.location?.lng;
    
    if (lat && lng) {
      return `🛰️ ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
    return '';
  };

  const getAddressFromCoords = async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      const data = await response.json();
      
      if (data.localityInfo && data.localityInfo.administrative) {
        const addressParts: string[] = [];
        if (data.locality) addressParts.push(data.locality);
        if (data.city) addressParts.push(data.city);
        if (data.principalSubdivision) addressParts.push(data.principalSubdivision);
        if (data.countryName) addressParts.push(data.countryName);
        
        return addressParts.join(', ') || 'Address not available';
      }
      
      return data.locality || data.city || data.principalSubdivision || 'Address not available';
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return 'Address not available';
    }
  };

  const captureCurrentLocation = async (): Promise<Location> => {
    setLocationLoading(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        });
      });

      const { latitude, longitude } = position.coords;
      const address = await getAddressFromCoords(latitude, longitude);
      
      return {
        type: 'automatic',
        coordinates: { lat: latitude, lng: longitude, latitude, longitude },
        address: address
      };
    } catch (locationError) {
      console.error('Error getting location:', locationError);
      let errorMessage = 'Unable to capture location';
      
      return {
        type: 'automatic',
        coordinates: { lat: undefined, lng: undefined },
        address: errorMessage
      };
    } finally {
      setLocationLoading(false);
    }
  };

  useEffect(() => {
    const autoCaptureLocation = async () => {
      if (!currentService.location || !currentService.location.address) {
        const locationData = await captureCurrentLocation();
        
        if (locationData.coordinates.lat) {
          const updatedLocation = {
            address: locationData.address,
            type: 'automatic' as const,
            coordinates: {
              lat: locationData.coordinates.lat!,
              lng: locationData.coordinates.lng!
            }
          };
          
          setCurrentService(prev => ({
            ...prev,
            location: updatedLocation
          }));
        }
      }
    };

    autoCaptureLocation();
  }, []);

  // Helper function to convert API response to ServiceDetailsService
  const convertApiResponseToServiceDetails = (response: any): ServiceDetailsService => {
    const serviceData = response.service || response.data || response;
    
    const validStatuses = ['active', 'pending', 'completed', 'assigned', 'cancelled'];
    const status = validStatuses.includes(serviceData.status) 
      ? serviceData.status 
      : 'pending' as const;
    
    const location = serviceData.location || {
      type: 'automatic' as const,
      coordinates: { lat: 0, lng: 0 },
      address: ''
    };
    
    // Map images with all possible GPS fields
    const images: ServiceImage[] = serviceData.images ? serviceData.images.map((img: any) => ({
      _id: img._id,
      id: img.id,
      url: img.url,
      path: img.path,
      caption: img.caption,
      latitude: img.latitude || img.location?.lat || null,
      longitude: img.longitude || img.location?.lng || null,
      simpleAddress: img.simpleAddress || img.locationAddress || img.location?.address || '',
      locationAddress: img.locationAddress || img.location?.address || '',
      takenAt: img.takenAt,
      public_id: img.public_id,
      location: img.location || {
        lat: img.latitude,
        lng: img.longitude,
        address: img.locationAddress || img.simpleAddress
      }
    })) : [];
    
    // Ensure meterReadings have proper type
    const meterReadings: MeterReading[] = serviceData.meterReadings ? serviceData.meterReadings.map((reading: any) => ({
      _id: reading._id,
      date: reading.date,
      dayNumber: reading.dayNumber || 0,
      startReading: reading.startReading,
      endReading: reading.endReading,
      unit: reading.unit || 'km',
      location: reading.location || {
        type: 'automatic' as const,
        coordinates: { lat: 0, lng: 0 },
        address: ''
      },
      recordedBy: reading.recordedBy || ''
    })) : [];
    
    return {
      ...serviceData,
      status,
      location,
      images,
      meterReadings
    };
  };

  const updateServiceStatus = async (newStatus: string) => {
    setLoading(true);
    try {
      let locationData = currentService.location;
      let locationForApi;

      if (!locationData || !locationData.address) {
        const capturedLocation = await captureCurrentLocation();
        locationForApi = {
          address: capturedLocation.address,
          type: capturedLocation.type as 'automatic' | 'manual',
          coordinates: capturedLocation.coordinates
        };
      } else {
        locationForApi = locationData;
      }

      const response = await api.services.updateServiceStatus(service._id, newStatus);

      if (response.success) {
        const updatedService = convertApiResponseToServiceDetails(response);
        setCurrentService(updatedService);
        setMessage(`Status updated to ${newStatus} with current location`);
        setTimeout(() => setMessage(''), 3000);
        
        if (onUpdate) {
          onUpdate();
        }
      } else {
        setMessage(response.message || 'Error updating status');
      }
    } catch (error: any) {
      console.error('Update status error:', error);
      setMessage(error.message || 'Error updating status');
    } finally {
      setLoading(false);
    }
  };

  const handleCaptureLocation = async () => {
    const locationData = await captureCurrentLocation();
    
    if (locationData.coordinates.lat) {
      const updatedLocation = {
        address: locationData.address,
        type: 'automatic' as const,
        coordinates: {
          lat: locationData.coordinates.lat!,
          lng: locationData.coordinates.lng!
        }
      };
      
      setCurrentService(prev => ({
        ...prev,
        location: updatedLocation
      }));
      
      try {
        await api.services.updateServiceStatus(service._id, currentService.status);
      } catch (error) {
        console.error('Error updating location in backend:', error);
      }
    }
  };

  // Updated handleImagesAdded function to refresh service data after upload
  const handleImagesAdded = async () => {
    setMessage('📸 Refreshing images...');
    
    try {
      // Fetch the updated service data from API
      const response = await api.services.getServiceById(service._id);
      
      if (response.success && response.data?.service) {
        const updatedService = convertApiResponseToServiceDetails(response);
        setCurrentService(updatedService);
        
        const newImageCount = updatedService.images ? updatedService.images.length - (service.images?.length || 0) : 0;
        setMessage(`✅ ${newImageCount} images uploaded successfully`);
        
        // Check if service should be auto-completed
        const uploadedCount = getImageUrls().length;
        const totalQuantity = updatedService.quantity || 0;
        
        if (totalQuantity > 0 && uploadedCount >= totalQuantity && 
            getServiceStatus(updatedService) !== 'completed') {
          updateServiceStatus('completed');
        }
        
        if (onUpdate) {
          onUpdate();
        }
      }
    } catch (error) {
      console.error('Error refreshing service after upload:', error);
      setMessage('Images uploaded but failed to refresh data');
    } finally {
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleAddReading = async () => {
    if (!newReading.startReading || !newReading.endReading) {
      setMessage('Please fill both start and end readings');
      return;
    }

    const start = parseFloat(newReading.startReading);
    const end = parseFloat(newReading.endReading);

    if (end <= start) {
      setMessage('End reading must be greater than start reading');
      return;
    }

    setLoading(true);
    try {
      const response = await api.services.addMeterReading(service._id, start, end);

      if (response.success) {
        const updatedService = convertApiResponseToServiceDetails(response);
        const newMeterReadings = updatedService.meterReadings || [];
        
        setMeterReadings(newMeterReadings);
        setCurrentService(updatedService);
        setNewReading({
          startReading: '',
          endReading: ''
        });
        setShowAddReading(false);
        setMessage('Meter reading added successfully!');
        setTimeout(() => setMessage(''), 3000);
        
        if (onUpdate) {
          onUpdate();
        }
      } else {
        setMessage(response.message || 'Error adding meter reading');
      }
    } catch (error: any) {
      console.error('Add reading error:', error);
      setMessage('Error adding meter reading: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReading = async (index: number) => {
    Alert.alert(
      'Delete Reading',
      'Are you sure you want to delete this reading?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const updatedReadings = [...meterReadings];
              updatedReadings.splice(index, 1);
              
              const updatedService: ServiceDetailsService = {
                ...currentService,
                meterReadings: updatedReadings
              };
              
              setMeterReadings(updatedReadings);
              setCurrentService(updatedService);
              setMessage('Meter reading deleted successfully!');
              setTimeout(() => setMessage(''), 3000);
              
              if (onUpdate) {
                onUpdate();
              }
            } catch (error: any) {
              console.error('Delete reading error:', error);
              setMessage('Error deleting meter reading: ' + error.message);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleEditReading = (index: number) => {
    const reading = meterReadings[index];
    setNewReading({
      startReading: reading.startReading.toString(),
      endReading: reading.endReading.toString()
    });
    setShowAddReading(true);
    
    const updatedReadings = [...meterReadings];
    updatedReadings.splice(index, 1);
    setMeterReadings(updatedReadings);
  };

  const getImageProgress = () => {
    const uploadedCount = getImageUrls().length;
    const totalQuantity = currentService.quantity || 0;
    
    return {
      current: uploadedCount,
      total: totalQuantity,
      isComplete: totalQuantity > 0 && uploadedCount >= totalQuantity
    };
  };

  const getTotalConsumption = (): number => {
    return meterReadings.reduce((total, reading) => {
      return total + (reading.endReading - reading.startReading);
    }, 0);
  };

  // ========== FIXED PDF EXPORT FUNCTION ==========
  const handleExportPDF = async () => {
    if (!currentService) {
      setMessage('No service data to export');
      return;
    }

    setExportLoading(true);
    setMessage('📄 Generating PDF...');

    try {
      // Use the API function we added
      const result = await api.services.exportPDF(currentService._id);
      
      if (result.success) {
        setMessage('✅ PDF downloaded successfully');
      } else {
        setMessage(`❌ PDF export failed: ${result.message}`);
      }
      
      setTimeout(() => setMessage(''), 3000);
    } catch (error: any) {
      console.error('PDF export error:', error);
      setMessage(`❌ PDF export failed: ${error.message}`);
    } finally {
      setExportLoading(false);
    }
  };

  // ========== Render Images Section with GPS Display ==========
  const renderImages = () => {
    const images = currentService.images || [];
    
    if (images.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Icon name="photo" size={48} color={colors.textLight} />
          <Text style={styles.emptyStateTitle}>No Images Yet</Text>
          <Text style={styles.emptyStateText}>
            Upload images using the Image Upload tab above
          </Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.section}>
        <View style={styles.imagesGrid}>
          {images.map((image, index) => (
            <View key={image._id || index} style={styles.imageCard}>
              <Image 
                source={{ uri: image.url }} 
                style={styles.image}
                resizeMode="cover"
              />
              <View style={styles.imageInfo}>
                <Text style={styles.imageCaption}>
                  {image.caption || `Image ${index + 1}`}
                </Text>
                
                {/* Display Location with Icon */}
                <View style={styles.imageLocationContainer}>
                  <Icon name="location-on" size={14} color={colors.info} />
                  <Text style={styles.imageLocation} numberOfLines={2}>
                    {getImageLocation(image)}
                  </Text>
                </View>
                
                {/* Display Coordinates if Available */}
                {hasGPSData(image) && (
                  <View style={styles.imageCoordinatesContainer}>
                    <Icon name="my-location" size={12} color={colors.success} />
                    <Text style={styles.imageCoordinates}>
                      {getImageCoordinates(image)}
                    </Text>
                  </View>
                )}
                
                {/* Display Timestamp */}
                {image.takenAt && (
                  <View style={styles.imageTimeContainer}>
                    <Icon name="access-time" size={12} color={colors.textLight} />
                    <Text style={styles.imageTime}>
                      {new Date(image.takenAt).toLocaleString()}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  };

  const renderMeterReadings = () => {
    const duration = calculateDuration();
    const totalConsumption = getTotalConsumption();

    return (
      <View style={styles.section}>
        {/* Meter Readings Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>TOTAL DAYS</Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>{duration}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>READINGS TAKEN</Text>
              <Text style={[styles.summaryValue, { color: colors.secondary }]}>{meterReadings.length}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>TOTAL DISTANCE</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {totalConsumption.toFixed(2)} km
              </Text>
            </View>
          </View>
        </View>

        {/* Add Reading Button */}
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.success }]}
          onPress={() => setShowAddReading(!showAddReading)}
        >
          <Icon name={showAddReading ? 'close' : 'add'} size={20} color={colors.white} />
          <Text style={[styles.buttonText, { color: colors.white }]}>
            {showAddReading ? 'Cancel' : 'Add Daily Reading'}
          </Text>
        </TouchableOpacity>

        {/* Add Reading Form Modal */}
        <Modal
          visible={showAddReading}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowAddReading(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Daily Meter Reading</Text>
                <TouchableOpacity onPress={() => setShowAddReading(false)}>
                  <Icon name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <View style={styles.dateCard}>
                  <Icon name="calendar-today" size={20} color={colors.white} />
                  <Text style={styles.dateText}>
                    Today's Date: {new Date().toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Start Reading (km) *</Text>
                  <TextInput
                    style={styles.input}
                    value={newReading.startReading}
                    onChangeText={(text) => setNewReading(prev => ({ ...prev, startReading: text }))}
                    placeholder="0.00"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textLight}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>End Reading (km) *</Text>
                  <TextInput
                    style={styles.input}
                    value={newReading.endReading}
                    onChangeText={(text) => setNewReading(prev => ({ ...prev, endReading: text }))}
                    placeholder="0.00"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textLight}
                  />
                </View>

                {newReading.startReading && newReading.endReading && (
                  <View style={styles.distanceCard}>
                    <Icon name="directions-car" size={20} color={colors.white} />
                    <Text style={styles.distanceText}>
                      Daily Distance: {(parseFloat(newReading.endReading) - parseFloat(newReading.startReading)).toFixed(2)} km
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.button, { backgroundColor: colors.primary, marginTop: 20 }]}
                  onPress={handleAddReading}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <>
                      <Icon name="save" size={20} color={colors.white} />
                      <Text style={[styles.buttonText, { color: colors.white }]}>
                        Save Reading
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Meter Readings List */}
        {meterReadings.length > 0 ? (
          <FlatList
            data={meterReadings}
            keyExtractor={(item, index) => item._id || index.toString()}
            renderItem={({ item, index }) => (
              <View style={styles.readingCard}>
                <View style={styles.readingHeader}>
                  <Text style={styles.readingDay}>Day {item.dayNumber || index + 1}</Text>
                  <Text style={styles.readingDate}>
                    {new Date(item.date).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.readingDetails}>
                  <View style={styles.readingItem}>
                    <Text style={styles.readingLabel}>Start</Text>
                    <Text style={styles.readingValue}>{item.startReading.toFixed(2)} km</Text>
                  </View>
                  <View style={styles.readingItem}>
                    <Text style={styles.readingLabel}>End</Text>
                    <Text style={styles.readingValue}>{item.endReading.toFixed(2)} km</Text>
                  </View>
                  <View style={styles.readingItem}>
                    <Text style={styles.readingLabel}>Distance</Text>
                    <Text style={[styles.readingValue, { color: colors.success }]}>
                      {(item.endReading - item.startReading).toFixed(2)} km
                    </Text>
                  </View>
                </View>
                <View style={styles.readingActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.info }]}
                    onPress={() => handleEditReading(index)}
                  >
                    <Icon name="edit" size={16} color={colors.white} />
                    <Text style={[styles.actionButtonText, { color: colors.white }]}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: colors.danger }]}
                    onPress={() => handleDeleteReading(index)}
                  >
                    <Icon name="delete" size={16} color={colors.white} />
                    <Text style={[styles.actionButtonText, { color: colors.white }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            contentContainerStyle={styles.readingsList}
          />
        ) : (
          <View style={styles.emptyState}>
            <Icon name="show-chart" size={48} color={colors.textLight} />
            <Text style={styles.emptyStateTitle}>No Meter Readings Yet</Text>
            <Text style={styles.emptyStateText}>
              Click "Add Daily Reading" to start tracking daily distance
            </Text>
          </View>
        )}
      </View>
    );
  };

  const DetailRow = ({ 
    label, 
    value, 
    isCode = false 
  }: { 
    label: string; 
    value: string; 
    isCode?: boolean;
  }) => (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      {isCode ? (
        <View style={styles.codeContainer}>
          <Text style={styles.codeText}>{value}</Text>
        </View>
      ) : (
        <Text style={styles.detailValue}>{value}</Text>
      )}
    </View>
  );

  const renderDetails = () => {
    const imageProgress = getImageProgress();
    const duration = calculateDuration();

    return (
      <ScrollView style={styles.section}>
        {/* Service Details Cards */}
        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="business" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Business Information</Text>
          </View>
          
          <DetailRow label="Business Name" value={currentService.businessName} />
          <DetailRow 
            label="Service Type" 
            value={currentService.serviceType === 'other' 
              ? currentService.customServiceType || ''
              : currentService.serviceType.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())
            } 
          />
          <DetailRow label="Description" value={currentService.description} />
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="assessment" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Quantity & Duration</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Quantity</Text>
            <View style={[styles.badge, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.badgeText, { color: colors.primary }]}>
                {currentService.quantity || '0'}
              </Text>
            </View>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.badgeText, { color: colors.white }]}>
                {duration} days
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="calendar-today" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Schedule</Text>
          </View>
          
          <DetailRow 
            label="Start Date" 
            value={currentService.startDate ? new Date(currentService.startDate).toLocaleDateString() : 'N/A'} 
          />
          <DetailRow 
            label="End Date" 
            value={currentService.endDate ? new Date(currentService.endDate).toLocaleDateString() : 'N/A'} 
          />
          {currentService.completionDate && (
            <DetailRow 
              label="Completed Date" 
              value={new Date(currentService.completionDate).toLocaleDateString()} 
            />
          )}
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="location-on" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Location & Contact</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Location Address</Text>
            <View style={styles.locationRow}>
              <Text style={styles.detailValue}>
                {currentService.location?.address || 'Not captured'}
              </Text>
              <TouchableOpacity
                style={[styles.smallButton, { backgroundColor: colors.info }]}
                onPress={handleCaptureLocation}
                disabled={locationLoading}
              >
                {locationLoading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Icon name="my-location" size={16} color={colors.white} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {currentService.location?.coordinates?.lat && (
            <DetailRow 
              label="Coordinates" 
              value={`${currentService.location.coordinates.lat?.toFixed(6)}, ${currentService.location.coordinates.lng?.toFixed(6)}`}
              isCode={true}
            />
          )}
          
          <DetailRow 
            label="Contact Number" 
            value={currentService.contactNumber || 'Not provided'} 
          />
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="refresh" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Status & Media</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Current Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(currentService.status) }]}>
              <Text style={styles.statusBadgeText}>
                {currentService.status.toUpperCase()}
                {imageProgress.isComplete && ' ✅'}
              </Text>
            </View>
          </View>

          {imageProgress.isComplete && (
            <View style={styles.completeBadge}>
              <Icon name="check-circle" size={16} color={colors.white} />
              <Text style={styles.completeText}>All images uploaded! Service auto-completed.</Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Images Uploaded</Text>
            <View style={styles.imageProgress}>
              <View style={[styles.imageBadge, { 
                backgroundColor: imageProgress.isComplete ? colors.success : colors.secondary 
              }]}>
                <Text style={[styles.imageBadgeText, { 
                  color: imageProgress.isComplete ? colors.white : colors.primary 
                }]}>
                  {imageProgress.current}/{imageProgress.total} images
                </Text>
              </View>
              
              {imageProgress.total > 0 && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View 
                      style={[
                        styles.progressFill,
                        { 
                          width: `${Math.min((imageProgress.current / imageProgress.total) * 100, 100)}%`,
                          backgroundColor: imageProgress.isComplete ? colors.success : colors.primary
                        }
                      ]} 
                    />
                  </View>
                  <View style={styles.progressTextRow}>
                    <Text style={styles.progressText}>Progress</Text>
                    <Text style={styles.progressText}>
                      {Math.round((imageProgress.current / imageProgress.total) * 100)}%
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Export PDF Button */}
          <TouchableOpacity
            style={[styles.exportPDFButton, { backgroundColor: colors.darkRed }]}
            onPress={handleExportPDF}
            disabled={exportLoading}
          >
            {exportLoading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Icon name="picture-as-pdf" size={20} color={colors.white} />
                <Text style={styles.exportPDFButtonText}>Export as PDF</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.sectionHeader}>
            <Icon name="trending-up" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Meter Readings Summary</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Readings</Text>
            <View style={[styles.badge, { backgroundColor: colors.info }]}>
              <Text style={[styles.badgeText, { color: colors.white }]}>
                {meterReadings.length} / {duration} days
              </Text>
            </View>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Distance</Text>
            <View style={[styles.badge, { backgroundColor: colors.success }]}>
              <Text style={[styles.badgeText, { color: colors.white }]}>
                {getTotalConsumption().toFixed(2)} km
              </Text>
            </View>
          </View>
        </View>

        {/* Status Update Section */}
        <View style={[styles.detailsCard, { marginBottom: 20 }]}>
          <Text style={styles.updateTitle}>Update Service Status</Text>
          <View style={styles.statusButtons}>
            {['pending', 'active', 'assigned', 'completed', 'cancelled'].map(status => {
              const isCurrent = currentService.status === status;
              const isLocked = status !== 'completed' && imageProgress.isComplete;
              
              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusButton,
                    { 
                      backgroundColor: isCurrent ? getStatusColor(status) : colors.lightGrey,
                      opacity: (loading || isCurrent || isLocked) ? 0.7 : 1
                    }
                  ]}
                  onPress={() => updateServiceStatus(status)}
                  disabled={loading || isCurrent || isLocked}
                >
                  <Text style={[
                    styles.statusButtonText,
                    { 
                      color: isCurrent ? colors.white : colors.text,
                      fontWeight: isCurrent ? '700' : '600'
                    }
                  ]}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                    {isCurrent && ' ✓'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.updateNote}>
            {imageProgress.isComplete ? 
              '✅ All images uploaded! Service is automatically completed.' : 
              '* Status updates will capture your current location automatically'
            }
          </Text>
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Icon name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.title} numberOfLines={1}>
            {currentService.businessName}
          </Text>
          <Text style={styles.subtitle}>
            Service ID: {currentService._id.substring(0, 8)}...
          </Text>
        </View>
      </View>

      {/* Message Alert */}
      {message ? (
        <View style={[
          styles.messageAlert,
          { 
            backgroundColor: message.includes('✅') || message.includes('📸') ? '#d1fae5' : 
                           message.includes('❌') ? '#fee2e2' : '#d1ecf1'
          }
        ]}>
          <Icon 
            name={message.includes('✅') || message.includes('📸') ? 'check-circle' : 'error'} 
            size={20} 
            color={message.includes('✅') || message.includes('📸') ? '#065f46' : '#991b1b'} 
          />
          <Text style={[
            styles.messageText,
            { 
              color: message.includes('✅') || message.includes('📸') ? '#065f46' : '#991b1b'
            }
          ]}>
            {message}
          </Text>
        </View>
      ) : null}

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeSection === 'details' && styles.activeTab
          ]}
          onPress={() => setActiveSection('details')}
        >
          <Icon 
            name="info" 
            size={20} 
            color={activeSection === 'details' ? colors.primary : colors.textLight} 
          />
          <Text style={[
            styles.tabText,
            activeSection === 'details' && styles.activeTabText
          ]}>
            Details
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeSection === 'images' && styles.activeTab
          ]}
          onPress={() => setActiveSection('images')}
        >
          <Icon 
            name="photo" 
            size={20} 
            color={activeSection === 'images' ? colors.primary : colors.textLight} 
          />
          <Text style={[
            styles.tabText,
            activeSection === 'images' && styles.activeTabText
          ]}>
            Images ({getImageUrls().length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeSection === 'meter-readings' && styles.activeTab
          ]}
          onPress={() => setActiveSection('meter-readings')}
        >
          <Icon 
            name="show-chart" 
            size={20} 
            color={activeSection === 'meter-readings' ? colors.primary : colors.textLight} 
          />
          <Text style={[
            styles.tabText,
            activeSection === 'meter-readings' && styles.activeTabText
          ]}>
            Readings ({meterReadings.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeSection === 'details' && renderDetails()}
      
      {/* ImageUpload section with props */}
      {activeSection === 'images' && (
        <ImageUpload 
          service={currentService}
          onImagesAdded={handleImagesAdded}
        />
      )}
      
      {activeSection === 'meter-readings' && renderMeterReadings()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textLight,
  },
  messageAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: colors.secondary,
    backgroundColor: colors.background,
  },
  tabText: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  section: {
    flex: 1,
  },
  detailsCard: {
    backgroundColor: colors.white,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  completeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  completeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  imageProgress: {
    gap: 8,
  },
  imageBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  imageBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressContainer: {
    gap: 4,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 11,
    color: colors.textLight,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallButton: {
    padding: 6,
    borderRadius: 6,
  },
  codeContainer: {
    backgroundColor: colors.background,
    padding: 8,
    borderRadius: 6,
  },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 12,
    color: colors.text,
  },
  updateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  statusButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  statusButtonText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  updateNote: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  summaryCard: {
    backgroundColor: colors.background,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textLight,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  modalBody: {
    padding: 16,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 16,
  },
  dateText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.white,
  },
  distanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginVertical: 16,
  },
  distanceText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  readingsList: {
    padding: 16,
  },
  readingCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  readingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  readingDay: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  readingDate: {
    fontSize: 14,
    color: colors.textLight,
  },
  readingDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  readingItem: {
    alignItems: 'center',
    flex: 1,
  },
  readingLabel: {
    fontSize: 12,
    color: colors.textLight,
    marginBottom: 4,
  },
  readingValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  readingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4,
    flex: 1,
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textLight,
    textAlign: 'center',
  },
  // Styles for image grid
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    justifyContent: 'space-between',
  },
  imageCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 150,
  },
  imageInfo: {
    padding: 10,
  },
  imageCaption: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 6,
  },
  imageLocationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    gap: 4,
  },
  imageLocation: {
    fontSize: 12,
    color: colors.info,
    flex: 1,
    lineHeight: 16,
  },
  imageCoordinatesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  imageCoordinates: {
    fontSize: 10,
    color: colors.success,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  imageTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  imageTime: {
    fontSize: 10,
    color: colors.textLight,
  },
  // PDF Export Button Styles
  exportPDFButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
    marginTop: 16,
  },
  exportPDFButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ServiceDetails;