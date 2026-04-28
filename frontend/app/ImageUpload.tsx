// app/ImageUpload.tsx - COMPLETE WORKING VERSION WITH FIXED CAMERA BUTTON
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform
} from 'react-native';
import { CameraView, CameraType, FlashMode, useCameraPermissions } from 'expo-camera';
import api from './utils/api';
import { generateDocument, PhotoData } from './utils/documentGenerator';

interface Service {
  _id: string;
  businessName?: string;
  name?: string;
  images?: ServiceImage[];
}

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

interface LocationData {
  latitude: number | null;
  longitude: number | null;
  simpleAddress: string;
  timestamp: string;
}

interface UploadProgress {
  progress: number;
  uploadedCount: number;
  totalFiles: number;
  speed: number;
  estimatedTime: string;
}

interface ImageUploadProps {
  service?: Service;
  onImagesAdded?: () => void;
}

const ImageUpload: React.FC<ImageUploadProps> = ({ service: propService, onImagesAdded }) => {
  const router = useRouter();
  const params = useLocalSearchParams<{ service?: string }>();
  
  const [service, setService] = useState<Service | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);
  const [showCameraModal, setShowCameraModal] = useState<boolean>(false);
  const [serviceImages, setServiceImages] = useState<ServiceImage[]>([]);
  const [deletingAll, setDeletingAll] = useState<boolean>(false);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [exportType, setExportType] = useState<string | null>(null);
  const [imageAddresses, setImageAddresses] = useState<Record<string, string>>({});
  const [uploadProgress] = useState<UploadProgress>({
    progress: 0,
    uploadedCount: 0,
    totalFiles: 0,
    speed: 0,
    estimatedTime: '0s'
  });
  
  const [cameraType, setCameraType] = useState<CameraType>('back');
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  
  const [permission, requestPermission] = useCameraPermissions();
  const hasCameraPermission = permission?.granted;
  
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  
  const cameraRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const uploadStartTimeRef = useRef<number>(0);

  useEffect(() => {
    try {
      if (propService) {
        setService(propService);
        console.log('📱 Service loaded from props:', propService._id);
        return;
      }
      
      if (params.service) {
        const parsedService = JSON.parse(params.service) as Service;
        setService(parsedService);
        console.log('📱 Service loaded from params:', parsedService._id);
      } else {
        setMessage('No service selected. Please select a service first.');
        setTimeout(() => {
          router.back();
        }, 3000);
      }
    } catch (error) {
      console.error('Error parsing service:', error);
      setMessage('Invalid service data');
    }
  }, [propService, params.service]);

  useEffect(() => {
    if (service?.images) {
      const images = Array.isArray(service.images) ? service.images : [];
      setServiceImages(images);
      
      images.forEach(image => {
        if (image.latitude && image.longitude && !image.simpleAddress) {
          getSimpleAddressFromCoordinates(image.latitude, image.longitude, image._id || image.id);
        }
      });
    }
  }, [service?.images]);

  useEffect(() => {
    (async () => {
      try {
        const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
        setHasLocationPermission(locationStatus === 'granted');
        
        if (!hasCameraPermission) {
          await requestPermission();
        }
      } catch (error) {
        console.error('Permission request error:', error);
      }
    })();
  }, []);

  const getSimpleAddressFromCoordinates = async (lat: number, lng: number, imageId?: string): Promise<string> => {
    if (!lat || !lng) return 'No GPS data';
    
    const cacheKey = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    
    if (imageAddresses[cacheKey] && imageAddresses[cacheKey] !== 'Getting location...') {
      return imageAddresses[cacheKey];
    }

    setImageAddresses(prev => ({
      ...prev,
      [cacheKey]: 'Getting location...'
    }));

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'MobileApp/1.0'
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`Geocoding failed: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data && data.address) {
        const addr = data.address;
        let area = '';
        let city = '';
        
        if (addr.suburb) area = addr.suburb;
        else if (addr.neighbourhood) area = addr.neighbourhood;
        else if (addr.city_district) area = addr.city_district;
        
        if (addr.city) city = addr.city;
        else if (addr.town) city = addr.town;
        else if (addr.village) city = addr.village;
        else if (addr.county) city = addr.county;
        
        let simpleAddress = '';
        
        if (area && city) {
          simpleAddress = `${area}, ${city}`;
        } else if (area) {
          simpleAddress = area;
        } else if (city) {
          simpleAddress = city;
        } else if (data.display_name) {
          const parts = data.display_name.split(',');
          simpleAddress = parts.slice(0, 2).join(', ').trim();
        } else {
          simpleAddress = `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
        
        simpleAddress = simpleAddress
          .replace(/^\d+\s*/, '')
          .replace(/\s*,\s*India$/i, '')
          .replace(/\s*,\s*Telangana$/i, '')
          .replace(/\s*,\s*TS$/i, '')
          .replace(/\s*,\s*\d{6}$/, '')
          .trim();
        
        setImageAddresses(prev => ({
          ...prev,
          [cacheKey]: simpleAddress
        }));
        
        if (imageId) {
          setServiceImages(prev => prev.map(img => {
            if ((img._id === imageId || img.id === imageId) && 
                img.latitude && img.longitude &&
                Math.abs(img.latitude - lat) < 0.0001 && 
                Math.abs(img.longitude - lng) < 0.0001) {
              return { ...img, simpleAddress };
            }
            return img;
          }));
        }
        
        return simpleAddress;
      }
    } catch (error) {
      console.warn('Address lookup failed:', error);
    }
    
    const fallback = `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    setImageAddresses(prev => ({
      ...prev,
      [cacheKey]: fallback
    }));
    return fallback;
  };

  const getCurrentLocation = async (): Promise<LocationData> => {
    if (!hasLocationPermission) {
      return { 
        latitude: null, 
        longitude: null, 
        simpleAddress: 'Location permission denied', 
        timestamp: new Date().toISOString() 
      };
    }

    if (currentLocation && (Date.now() - new Date(currentLocation.timestamp).getTime() < 30000)) {
      return currentLocation;
    }

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: new Date().toISOString(),
        simpleAddress: ''
      };

      try {
        const simpleAddress = await getSimpleAddressFromCoordinates(locationData.latitude!, locationData.longitude!);
        locationData.simpleAddress = simpleAddress;
      } catch {
        locationData.simpleAddress = `Location (${locationData.latitude!.toFixed(4)}, ${locationData.longitude!.toFixed(4)})`;
      }

      setCurrentLocation(locationData);
      return locationData;
    } catch (error) {
      console.log('Geolocation error:', error);
      const locationData: LocationData = { 
        latitude: null, 
        longitude: null, 
        simpleAddress: 'Location access failed',
        timestamp: new Date().toISOString()
      };
      setCurrentLocation(locationData);
      return locationData;
    }
  };

  const handleUploadComplete = () => {
    if (onImagesAdded) {
      onImagesAdded();
    }
  };

  const handleBulkUpload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await uploadImages(result.assets);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to select images');
    }
  };

  const uploadImages = async (assets: ImagePicker.ImagePickerAsset[]) => {
    if (assets.length === 0) return;

    if (!service) {
      setMessage('Error: Service data is missing');
      return;
    }
    
    if (!service._id) {
      setMessage('Error: Service ID is missing');
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    abortControllerRef.current = new AbortController();
    
    setUploading(true);
    setMessage(`🚀 Preparing ${assets.length} images for upload...`);
    uploadStartTimeRef.current = Date.now();

    try {
      const location = await getCurrentLocation();

      const imagesData = assets.map((asset, index) => ({
        uri: asset.uri,
        type: 'image/jpeg',
        name: asset.uri.split('/').pop() || `image_${Date.now()}_${index}.jpg`,
        caption: `Image ${serviceImages.length + index + 1}`,
        latitude: location.latitude !== null ? location.latitude.toString() : null,
        longitude: location.longitude !== null ? location.longitude.toString() : null,
        locationAddress: location.simpleAddress || '',
        source: 'gallery' as const
      }));

      const response = await api.services.uploadImages(
        service._id,
        imagesData
      );

      if (response.success) {
        const uploadedImages = response.data?.images || response.images || [];
        const totalTime = (Date.now() - uploadStartTimeRef.current) / 1000;
        
        uploadedImages.forEach((image: ServiceImage) => {
          if (image.latitude && image.longitude) {
            getSimpleAddressFromCoordinates(image.latitude, image.longitude, image._id || image.id);
          }
        });
        
        setServiceImages(prev => [...prev, ...uploadedImages]);
        
        let successMessage = `🚀 ${uploadedImages.length} images uploaded in ${totalTime.toFixed(1)}s`;
        if (location.simpleAddress && location.simpleAddress !== 'Location access failed') {
          successMessage += ` • Location: ${location.simpleAddress}`;
        }
        
        setMessage(successMessage);
        handleUploadComplete();
        fetchServiceImages();
        
        setTimeout(() => {
          setMessage('');
        }, 5000);
      } else {
        setMessage(response.message || 'Upload failed');
      }

    } catch (error: any) {
      console.error('Upload error:', error);
      if (error.name === 'AbortError') {
        setMessage('Upload cancelled');
      } else {
        setMessage(`Error: ${error.message || 'Upload failed'}`);
      }
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
    }
  };

  const cancelUpload = () => {
    if (abortControllerRef.current && uploading) {
      abortControllerRef.current.abort();
      setMessage('Upload cancelled');
      setUploading(false);
    }
  };

  const startCamera = async () => {
    if (!hasCameraPermission) {
      const permissionResult = await requestPermission();
      if (!permissionResult.granted) {
        Alert.alert('Camera Permission', 'Please allow camera access in settings');
        return;
      }
    }
    setShowCameraModal(true);
    await getCurrentLocation();
  };

  const takePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        exif: true,
        skipProcessing: false
      });

      if (photo) {
        setShowCameraModal(false);
        await uploadCameraPhoto(photo.uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
      setShowCameraModal(false);
    }
  };

  const uploadCameraPhoto = async (photoUri: string) => {
    if (!service) {
      setMessage('Error: Service data is missing');
      setUploading(false);
      return;
    }
    
    if (!service._id) {
      setMessage('Error: Service ID is missing');
      setUploading(false);
      return;
    }

    setUploading(true);
    setMessage('📤 Uploading camera image...');

    try {
      const location = await getCurrentLocation();
      
      const manipulatedImage = await manipulateAsync(
        photoUri,
        [{ resize: { width: 1280 } }],
        { compress: 0.8, format: SaveFormat.JPEG }
      );

      const response = await api.services.uploadImages(
        service._id,
        [{
          uri: manipulatedImage.uri,
          type: 'image/jpeg',
          name: `camera_${Date.now()}.jpg`,
          caption: `Camera Image ${serviceImages.length + 1}`,
          latitude: location.latitude !== null ? location.latitude.toString() : null,
          longitude: location.longitude !== null ? location.longitude.toString() : null,
          locationAddress: location.simpleAddress,
          source: 'camera' as const
        }]
      );

      if (response.success) {
        const uploadedImage = response.data?.images?.[0] || response.images?.[0];
        
        if (uploadedImage) {
          setServiceImages(prev => [...prev, uploadedImage]);
          
          let successMsg = `✅ Camera image uploaded`;
          if (location.simpleAddress && location.simpleAddress !== 'Location access failed') {
            successMsg += ` at ${location.simpleAddress}`;
          }
          setMessage(successMsg);
          
          handleUploadComplete();
          fetchServiceImages();
          
          setTimeout(() => {
            setMessage('');
          }, 3000);
        }
      } else {
        setMessage(response.message || 'Camera upload failed');
      }

    } catch (error: any) {
      console.error('Camera upload error:', error);
      setMessage(`❌ Camera upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const fetchServiceImages = async () => {
    if (!service?._id) return;
    
    try {
      const response = await api.services.getServiceById(service._id);
      
      if (response.success && response.data?.service?.images) {
        const images = response.data.service.images;
        setServiceImages(images);
      }
    } catch (error) {
      console.error('Fetch images error:', error);
    }
  };

  const deleteImage = async (imageId?: string) => {
    if (!imageId) {
      Alert.alert('Error', 'Invalid image ID');
      return;
    }

    Alert.alert(
      'Delete Image',
      'Are you sure you want to delete this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingImageId(imageId);
              setMessage('🗑️ Deleting image...');
              
              const currentImages = [...serviceImages];
              
              setServiceImages(prev => prev.filter(img => 
                (img._id || img.id) !== imageId
              ));
              
              if (service?._id) {
                const response = await api.services.deleteImage(service._id, imageId);
                
                if (response && response.success) {
                  setMessage('✅ Image deleted successfully');
                  handleUploadComplete();
                  setTimeout(() => {
                    fetchServiceImages();
                  }, 500);
                } else {
                  const errorMsg = response?.message || 'Server error';
                  setMessage(`❌ Delete failed: ${errorMsg}`);
                  setServiceImages(currentImages);
                }
              }
              
              setTimeout(() => {
                setMessage('');
              }, 3000);
              
            } catch (error: any) {
              console.error('❌ Delete error:', error);
              setMessage(`❌ Delete failed: ${error.message}`);
              fetchServiceImages();
            } finally {
              setDeletingImageId(null);
            }
          }
        }
      ]
    );
  };

  const deleteAllImages = async () => {
    if (serviceImages.length === 0) {
      setMessage('No images to delete');
      return;
    }

    Alert.alert(
      'Delete All Images',
      `Are you sure you want to delete ALL ${serviceImages.length} images? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            setDeletingAll(true);
            setMessage(`🚀 Deleting ${serviceImages.length} images...`);

            try {
              const currentImages = [...serviceImages];
              
              setServiceImages([]);
              setImageAddresses({});
              
              if (service?._id) {
                const response = await api.services.deleteAllImages(service._id);
                
                if (response && response.success) {
                  const deletedCount = response.data?.deletedCount || currentImages.length;
                  setMessage(`✅ ${deletedCount} images deleted successfully`);
                  handleUploadComplete();
                } else {
                  const errorMsg = response?.message || 'Server error';
                  setMessage(`❌ Delete failed: ${errorMsg}`);
                  setServiceImages(currentImages);
                }
              }
              
              setTimeout(() => {
                setMessage('');
              }, 3000);
              
            } catch (error: any) {
              console.error('❌ Delete all error:', error);
              setMessage(`❌ Delete failed: ${error.message}`);
              fetchServiceImages();
            } finally {
              setDeletingAll(false);
            }
          }
        }
      ]
    );
  };

  const handleGenerateDocument = async (format: 'pdf' | 'ppt' | 'zip') => {
    if (!serviceImages.length) {
      setMessage('No images to export');
      return;
    }

    setExporting(true);
    setExportType(format === 'ppt' ? 'ppt' : format);
    setMessage(`Generating ${format === 'ppt' ? 'PowerPoint' : format.toUpperCase()}...`);

    try {
      const photos = serviceImages.map((image, index): PhotoData => {
        let address = image.simpleAddress;
        if (!address && image.latitude && image.longitude) {
          const cacheKey = `${image.latitude.toFixed(6)},${image.longitude.toFixed(6)}`;
          address = imageAddresses[cacheKey] || `Location (${image.latitude!.toFixed(4)}, ${image.longitude!.toFixed(4)})`;
        }
        
        return {
          file_url: image.url || image.path || '',
          file_name: image.caption || `Image ${index + 1}`,
          captured_at: image.takenAt || new Date().toISOString(),
          latitude: image.latitude,
          longitude: image.longitude,
          location_name: address || 'No location',
        };
      }).filter(photo => photo.file_url);

      const title = service?.businessName || service?.name || 'Service Report';
      
      const exportFormat = format === 'ppt' ? 'ppt' : format;
      
      const result = await generateDocument(photos, {
        format: exportFormat as 'pdf' | 'csv' | 'ppt',
        title: title,
        includePhotos: true
      });
      
      if (result.success) {
        let successMessage = `✅ ${format === 'ppt' ? 'PowerPoint' : format.toUpperCase()} generated with ${photos.length} images`;
        
        if (result.filePath) {
          successMessage += `\n📍 Saved to: ${result.filePath}`;
        }
        
        if (Platform.OS === 'web') {
          successMessage = `✅ ${format === 'ppt' ? 'PowerPoint' : format.toUpperCase()} downloaded - check your downloads folder`;
        }
        
        setMessage(successMessage);
      } else {
        const errorMsg = result.error || 'Unknown error occurred';
        setMessage(`❌ ${format === 'ppt' ? 'PowerPoint' : format.toUpperCase()} generation failed: ${errorMsg}`);
      }
      
      setTimeout(() => {
        setMessage('');
      }, 5000);
      
    } catch (error: any) {
      console.error('Document error:', error);
      
      let errorMessage = error.message || 'Unknown error';
      
      if (errorMessage.includes('storage directory')) {
        errorMessage = 'Storage permission denied. Please check app permissions.';
      } else if (errorMessage.includes('Network')) {
        errorMessage = 'Network error. Please check your connection.';
      } else if (errorMessage.includes('permission')) {
        errorMessage = 'Permission denied. Please check app permissions.';
      }
      
      setMessage(`❌ ${format === 'ppt' ? 'PowerPoint' : format.toUpperCase()} generation failed: ${errorMessage}`);
      setTimeout(() => setMessage(''), 5000);
    } finally {
      setExporting(false);
      setExportType(null);
    }
  };

  const refreshImages = async () => {
    setMessage('Refreshing...');
    await fetchServiceImages();
    setMessage('✅ Refreshed');
    
    setTimeout(() => {
      setMessage('');
    }, 3000);
  };

  const getDisplayAddress = (image: ServiceImage): string => {
    if (image.simpleAddress && image.simpleAddress !== 'Getting location...' && image.simpleAddress !== 'No GPS data') {
      return image.simpleAddress;
    }
    
    if (image.locationAddress) {
      return image.locationAddress;
    }
    
    if (image.location?.address) {
      return image.location.address;
    }
    
    if (image.latitude && image.longitude) {
      const cacheKey = `${image.latitude.toFixed(6)},${image.longitude.toFixed(6)}`;
      const cachedAddress = imageAddresses[cacheKey];
      
      if (cachedAddress) {
        return cachedAddress;
      }
      
      getSimpleAddressFromCoordinates(image.latitude, image.longitude, image._id || image.id);
      return 'Getting location...';
    }
    
    return 'No GPS data';
  };

  const toggleFlash = () => {
    setFlashMode(current => 
      current === 'on' ? 'off' : 'on'
    );
  };

  const switchCamera = () => {
    setCameraType(current => 
      current === 'back' ? 'front' : 'back'
    );
  };

  const handleGoBack = () => {
    router.back();
  };

  if (!service) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>No Service Selected</Text>
        <Text style={styles.errorText}>
          Please select a service from the dashboard to upload images.
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#01311F', marginTop: 20 }]}
          onPress={handleGoBack}
        >
          <Text style={[styles.buttonText, { color: '#ffffff' }]}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (permission === null) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#01311F" />
        <Text style={styles.loadingText}>Requesting permissions...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Modal
        visible={showCameraModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowCameraModal(false)}
      >
        <View style={styles.cameraContainer}>
          {hasCameraPermission ? (
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing={cameraType}
              flash={flashMode}
            >
              <View style={styles.cameraOverlay}>
                {/* Location badge at top */}
                {currentLocation?.simpleAddress && (
                  <View style={styles.locationBadge}>
                    <Text style={styles.locationBadgeText}>📍 {currentLocation.simpleAddress}</Text>
                  </View>
                )}
                
                {/* Empty space to push controls to bottom */}
                <View style={{ flex: 1 }} />
                
                {/* Camera controls at bottom */}
                <View style={styles.cameraControlsContainer}>
                  <TouchableOpacity style={styles.cameraSideButton} onPress={toggleFlash}>
                    <Text style={styles.cameraSideButtonText}>{flashMode === 'on' ? '🔦' : '⚡'}</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.captureButton} onPress={takePhoto}>
                    <View style={styles.captureButtonInner} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.cameraSideButton} onPress={switchCamera}>
                    <Text style={styles.cameraSideButtonText}>🔄</Text>
                  </TouchableOpacity>
                </View>

                {/* Close button at top right */}
                <TouchableOpacity
                  style={styles.closeCameraButton}
                  onPress={() => setShowCameraModal(false)}
                >
                  <Text style={styles.closeCameraText}>✕</Text>
                </TouchableOpacity>
              </View>
            </CameraView>
          ) : (
            <View style={styles.permissionDenied}>
              <Text style={styles.permissionDeniedText}>Camera permission denied</Text>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: '#01311F', marginTop: 20 }]}
                onPress={() => requestPermission()}
              >
                <Text style={[styles.buttonText, { color: '#ffffff' }]}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {service.businessName || 'Upload Images'}
          </Text>
          <Text style={styles.headerSubtitle}>
            Service ID: {service._id.substring(0, 8)}...
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.uploadSection}>
          <Text style={styles.uploadTitle}>🚀 Ultra-Fast Image Upload</Text>

          {message ? (
            <View style={[
              styles.messageContainer,
              message.includes('✅') || message.includes('🚀') ? styles.successMessage :
              message.includes('❌') ? styles.errorMessage : styles.infoMessage
            ]}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          ) : null}

          {uploading && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${uploadProgress.progress}%` }]} />
              </View>
              <View style={styles.progressInfo}>
                <Text style={styles.progressText}>
                  {uploadProgress.uploadedCount}/{uploadProgress.totalFiles} files
                </Text>
                <Text style={styles.progressText}>
                  {uploadProgress.progress}%
                </Text>
              </View>
              {uploadProgress.progress < 100 && (
                <TouchableOpacity style={styles.cancelButton} onPress={cancelUpload}>
                  <Text style={styles.cancelButtonText}>Cancel Upload</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.uploadButton, uploading && styles.buttonDisabled]}
              onPress={handleBulkUpload}
              disabled={uploading}
            >
              <Text style={styles.uploadButtonText}>🚀 Upload Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cameraButtonMain, uploading && styles.buttonDisabled]}
              onPress={startCamera}
              disabled={uploading}
            >
              <Text style={styles.cameraButtonText}>📷 Take Photo</Text>
            </TouchableOpacity>
          </View>
        </View>

        {serviceImages.length > 0 && (
          <View style={styles.exportSection}>
            <Text style={styles.exportTitle}>📊 Export Report</Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[styles.exportButton, (exporting && exportType === 'ppt') && styles.buttonDisabled]}
                onPress={() => handleGenerateDocument('ppt')}
                disabled={exporting}
              >
                <Text style={styles.exportButtonText}>
                  {(exporting && exportType === 'ppt') ? 'Generating...' : '📊 PowerPoint'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.exportButton, (exporting && exportType === 'pdf') && styles.buttonDisabled]}
                onPress={() => handleGenerateDocument('pdf')}
                disabled={exporting}
              >
                <Text style={styles.exportButtonText}>
                  {(exporting && exportType === 'pdf') ? 'Generating...' : '📄 PDF'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {serviceImages.length > 0 && (
          <View style={styles.imagesContainer}>
            <View style={styles.imagesHeader}>
              <Text style={styles.imagesTitle}>
                📷 Service Images ({serviceImages.length})
              </Text>
              <View style={styles.headerButtons}>
                <TouchableOpacity 
                  style={[styles.headerButton, (deletingAll || uploading) && styles.buttonDisabled]}
                  onPress={refreshImages}
                  disabled={deletingAll || uploading}
                >
                  <Text style={styles.headerButtonText}>🔄 Refresh</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.headerButton, styles.deleteButton, (deletingAll || uploading) && styles.buttonDisabled]}
                  onPress={deleteAllImages}
                  disabled={deletingAll || uploading}
                >
                  <Text style={styles.headerButtonText}>
                    {deletingAll ? 'Deleting...' : '🗑️ Delete All'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.imagesGrid}>
              {serviceImages.map((image, index) => {
                const imageId = image._id || image.id;
                const isDeleting = deletingImageId === imageId;
                
                return (
                  <View key={imageId || `img-${index}`} style={styles.imageCard}>
                    <TouchableOpacity
                      style={[
                        styles.deleteImageButton,
                        isDeleting && styles.deletingImageButton
                      ]}
                      onPress={() => deleteImage(imageId)}
                      disabled={isDeleting || deletingAll}
                    >
                      <Text style={styles.deleteImageText}>
                        {isDeleting ? '...' : '×'}
                      </Text>
                    </TouchableOpacity>
                    <Image
                      source={{ uri: image.url || image.path }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                    <View style={styles.imageInfo}>
                      <Text style={styles.imageCaption} numberOfLines={1}>
                        {image.caption || `Image ${index + 1}`}
                      </Text>
                      <View style={styles.locationContainer}>
                        <Text style={styles.locationIcon}>📍</Text>
                        <Text style={styles.locationText} numberOfLines={2}>
                          {getDisplayAddress(image)}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {serviceImages.length === 0 && !uploading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📷</Text>
            <Text style={styles.emptyStateTitle}>No Images Yet</Text>
            <Text style={styles.emptyStateText}>
              Upload images for {service.businessName || 'this service'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              Use the buttons above to upload from gallery or camera
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F2ED',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#718096',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F3F2ED',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#dc3545',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  backButtonText: {
    fontSize: 16,
    color: '#01311F',
    fontWeight: '600',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#01311F',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#718096',
  },
  scrollView: {
    flex: 1,
    padding: 15,
  },
  uploadSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  uploadTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  messageContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  successMessage: {
    backgroundColor: '#d4edda',
  },
  errorMessage: {
    backgroundColor: '#f8d7da',
  },
  infoMessage: {
    backgroundColor: '#d1ecf1',
  },
  messageText: {
    fontSize: 14,
    textAlign: 'center',
  },
  progressContainer: {
    marginVertical: 15,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
  },
  cancelButton: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#ef4444',
    borderRadius: 5,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  uploadButton: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f093fb',
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
    maxWidth: 200,
  },
  cameraButtonMain: {
    flex: 1,
    padding: 15,
    backgroundColor: '#11998e',
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
    maxWidth: 200,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  cameraButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  exportSection: {
    backgroundColor: '#d4fc79',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  exportTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 15,
  },
  exportButton: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f093fb',
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
    maxWidth: 200,
  },
  exportButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  imagesContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
  },
  imagesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  imagesTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  headerButton: {
    padding: 10,
    backgroundColor: '#6c757d',
    borderRadius: 6,
    minWidth: 90,
    alignItems: 'center',
  },
  deleteButton: {
    backgroundColor: '#dc3545',
  },
  headerButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  imagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageCard: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'white',
    marginBottom: 12,
  },
  deleteImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(220,53,69,0.9)',
    borderRadius: 14,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  deletingImageButton: {
    backgroundColor: 'rgba(108,117,125,0.9)',
  },
  deleteImageText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  image: {
    width: '100%',
    height: 160,
  },
  imageInfo: {
    padding: 10,
  },
  imageCaption: {
    fontWeight: 'bold',
    fontSize: 12,
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  locationIcon: {
    fontSize: 10,
  },
  locationText: {
    fontSize: 10,
    color: '#667eea',
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyStateTitle: {
    fontSize: 18,
    marginBottom: 10,
    color: '#333',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    padding: 20,
  },
  locationBadge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 12,
    borderRadius: 8,
    alignSelf: 'center',
    maxWidth: '90%',
    marginTop: 40,
  },
  locationBadgeText: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
  cameraControlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
    width: '100%',
  },
  cameraSideButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  cameraSideButtonText: {
    color: 'white',
    fontSize: 24,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  captureButtonInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#28a745',
  },
  closeCameraButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  closeCameraText: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
  },
  permissionDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'black',
    padding: 20,
  },
  permissionDeniedText: {
    color: 'white',
    fontSize: 18,
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
    minWidth: 120,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ImageUpload;