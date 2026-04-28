import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  FlatList
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AddService from './AddService';
import api, { Service, User, AdminStats, OwnerStats } from './utils/api';
import WorkerDetails from './Workerdetails';

type AdminDashboardProps = {
  user: User | null;
  onLogout?: () => void;
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user: propUser, onLogout }) => {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'all-services' | 'active-services' | 'add-service' | 'worker-details'>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [activeServices, setActiveServices] = useState<Service[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [availableWorkers, setAvailableWorkers] = useState<User[]>([]);
  const [assigningService, setAssigningService] = useState<Service | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState<string>('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [user, setUser] = useState<User | null>(propUser);
  const [userFilter, setUserFilter] = useState<'all' | 'admin' | 'worker' | 'client'>('all');
  const [addServiceKey, setAddServiceKey] = useState(0);

  // Image Gallery Modal State
  const [imageGalleryVisible, setImageGalleryVisible] = useState(false);
  const [selectedServiceForGallery, setSelectedServiceForGallery] = useState<Service | null>(null);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);

  // Dark Blue Theme Colors - ALL CARDS USE SAME COLOR
  const colors = {
    primary: '#01311F',
    primaryLight: '#1a4731',
    primaryDark: '#001a0f',
    secondary: '#C6AA58',
    secondaryLight: '#d4b96a',
    secondaryDark: '#b8994a',
    olive: '#808000',
    oliveLight: '#9a9a2e',
    oliveDark: '#666600',
    darkBlue: '#1E3A8A',
    darkBlueLight: '#2563EB',
    darkBlueDark: '#172554',
    darkBlueMuted: '#3B82F6',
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

  const screenWidth = Dimensions.get('window').width;
  const isMobile = screenWidth < 768;

  useEffect(() => {
    if (propUser) {
      setUser(propUser);
    }
    else if (params.user) {
      try {
        const userFromParams = JSON.parse(params.user as string);
        setUser(userFromParams);
      } catch (error) {
        console.error('Error parsing user from params:', error);
      }
    }
    else {
      fetchCurrentUser();
    }
  }, [propUser, params.user]);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.auth.getMe();
      if (response.success && response.user) {
        setUser(response.user);
      } else {
        Alert.alert('Error', 'Failed to fetch user data. Please login again.');
        handleLogout();
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      Alert.alert('Error', 'Failed to fetch user data. Please login again.');
      handleLogout();
    }
  };

  useEffect(() => {
    if (!user) return;
    
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'all-services') {
      fetchAllServices();
      fetchAvailableWorkers();
    } else if (activeTab === 'active-services') {
      fetchActiveServices();
      fetchAvailableWorkers();
    } else if (activeTab === 'dashboard') {
      fetchStats();
      fetchActiveServices();
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [userFilter]);

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      
      if (onLogout) {
        onLogout();
      } else {
        router.replace('/login');
      }
    } catch (error) {
      console.error('Logout error:', error);
      router.replace('/login');
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.admin.getUsers();
      if (response.success && response.users) {
        setUsers(response.users);
      } else {
        setMessage(response.message || 'Failed to fetch users');
      }
    } catch (error: any) {
      setMessage('Error fetching users: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAllServices = async () => {
    setLoading(true);
    try {
      const response = await api.admin.getAllServices();
      if (response.success && response.services) {
        setAllServices(response.services);
      } else {
        setMessage(response.message || 'Failed to fetch services');
      }
    } catch (error: any) {
      setMessage('Error fetching services: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveServices = async () => {
    setLoading(true);
    try {
      const response = await api.admin.getAllServices('active');
      if (response.success && response.services) {
        setActiveServices(response.services);
      } else {
        setMessage(response.message || 'Failed to fetch active services');
      }
    } catch (error: any) {
      setMessage('Error fetching active services: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await api.admin.getStats();
      if (response.success && response.stats) {
        const statsData = response.stats as any;
        if (statsData.totalAdmins !== undefined) {
          setStats(response.stats as AdminStats);
        } else {
          const adminStats: AdminStats = {
            totalUsers: statsData.totalUsers || 0,
            totalAdmins: 0,
            totalWorkers: statsData.totalWorkers || 0,
            totalServices: statsData.totalServices || 0,
            servicesByStatus: statsData.servicesByStatus || [],
            servicesByUser: statsData.servicesByUser || [],
            assignedServices: statsData.assignedServices || 0,
            unassignedServices: statsData.unassignedServices || 0
          };
          setStats(adminStats);
        }
      } else {
        setMessage(response.message || 'Failed to fetch stats');
      }
    } catch (error: any) {
      setMessage('Error fetching stats: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableWorkers = async () => {
    try {
      const response = await api.admin.getAvailableWorkers();
      if (response.success && response.workers) {
        setAvailableWorkers(response.workers);
      } else {
        setMessage(response.message || 'Failed to fetch workers');
      }
    } catch (error: any) {
      setMessage('Error fetching workers: ' + (error.message || 'Unknown error'));
    }
  };

  const fetchServiceImages = async (serviceId: string) => {
    setLoadingImages(true);
    try {
      console.log('📸 Fetching images for service:', serviceId);
      
      const response = await api.services.getServiceById(serviceId);
      
      if (response.success && response.service) {
        const service = response.service;
        const images = service.images || [];
        
        console.log(`📸 Found ${images.length} images for service`);
        
        if (images.length > 0) {
          setGalleryImages(images);
        } else {
          setGalleryImages([]);
          Alert.alert('No Images', 'This service has no images yet.');
        }
      } else {
        Alert.alert('Error', response.message || 'Failed to fetch images');
      }
    } catch (error: any) {
      console.error('❌ Error fetching images:', error);
      Alert.alert('Error', 'Failed to fetch images: ' + (error.message || 'Unknown error'));
    } finally {
      setLoadingImages(false);
    }
  };

  const handleImageClick = (service: Service) => {
    console.log('📸 Image count clicked for service:', service.businessName, 'Images:', service.images?.length || 0);
    
    setSelectedServiceForGallery(service);
    
    if (service.images && service.images.length > 0) {
      setGalleryImages(service.images);
      setImageGalleryVisible(true);
    } else {
      fetchServiceImages(service._id).then(() => {
        setImageGalleryVisible(true);
      });
    }
  };

  const closeImageGallery = () => {
    setImageGalleryVisible(false);
    setSelectedServiceForGallery(null);
    setGalleryImages([]);
  };

  const deleteUser = async (userId: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this user and all their services?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.admin.deleteUser(userId);
              if (response.success) {
                setMessage('User deleted successfully');
                fetchUsers();
              } else {
                setMessage(response.message || 'Failed to delete user');
              }
            } catch (error: any) {
              setMessage('Error deleting user: ' + (error.message || 'Unknown error'));
            }
          }
        }
      ]
    );
  };

  const deleteService = async (serviceId: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this service?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.admin.deleteService(serviceId);
              if (response.success) {
                setMessage('Service deleted successfully');
                if (activeTab === 'all-services') {
                  fetchAllServices();
                } else if (activeTab === 'active-services') {
                  fetchActiveServices();
                }
              } else {
                setMessage(response.message || 'Failed to delete service');
              }
            } catch (error: any) {
              setMessage('Error deleting service: ' + (error.message || 'Unknown error'));
            }
          }
        }
      ]
    );
  };

  const assignService = async (serviceId: string, workerId: string) => {
    if (!serviceId) {
      setMessage('Error: Service ID is required');
      return;
    }
    
    if (!workerId) {
      setMessage('Error: Worker ID is required');
      return;
    }

    setLoading(true);
    try {
      const response = await api.admin.assignService(serviceId, workerId);
      
      if (response.success) {
        setMessage('✅ Service assigned successfully!');
        setIsModalVisible(false);
        setAssigningService(null);
        setSelectedWorker('');
        
        if (activeTab === 'all-services') {
          await fetchAllServices();
        } else if (activeTab === 'active-services') {
          await fetchActiveServices();
        }
      } else {
        const errorMsg = response.message || 'Failed to assign service';
        setMessage(`❌ Error: ${errorMsg}`);
        
        Alert.alert(
          'Assignment Failed',
          errorMsg,
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      const errorMsg = error.message || 'Unknown error';
      setMessage(`❌ Error assigning service: ${errorMsg}`);
      
      Alert.alert(
        'Assignment Error',
        `Failed to assign service: ${errorMsg}`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const unassignService = async (serviceId: string) => {
    if (!serviceId) {
      setMessage('Error: Service ID is required');
      return;
    }

    Alert.alert(
      'Confirm Unassign',
      'Are you sure you want to unassign this service from the worker?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unassign',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await api.admin.unassignService(serviceId);
              if (response.success) {
                setMessage('✅ Service unassigned successfully!');
                if (activeTab === 'all-services') {
                  fetchAllServices();
                } else if (activeTab === 'active-services') {
                  fetchActiveServices();
                }
              } else {
                setMessage(response.message || 'Failed to unassign service');
              }
            } catch (error: any) {
              setMessage('Error unassigning service: ' + (error.message || 'Unknown error'));
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const calculateDuration = (startDate?: string, endDate?: string): string => {
    if (!startDate || !endDate) return 'N/A';
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return `${days} day${days !== 1 ? 's' : ''}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return colors.success;
      case 'pending': return colors.warning;
      case 'completed': return colors.info;
      default: return colors.textLight;
    }
  };

  const formatRoleName = (role: string) => {
    switch(role) {
      case 'user': return 'WORKER';
      case 'admin': return 'ADMIN';
      case 'owner': return 'OWNER';
      case 'client': return 'CLIENT';
      default: return role.toUpperCase();
    }
  };

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'admin': return colors.primary;
      case 'owner': return colors.info;
      case 'client': return colors.success;
      case 'user': return colors.darkBlue;
      default: return colors.textLight;
    }
  };

  const getFilteredUsers = () => {
    if (userFilter === 'all') return users;
    if (userFilter === 'admin') return users.filter(u => u.role === 'admin');
    if (userFilter === 'worker') return users.filter(u => u.role === 'user');
    if (userFilter === 'client') return users.filter(u => u.role === 'client');
    return users;
  };

  const renderImageGalleryModal = () => {
    if (!imageGalleryVisible) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={imageGalleryVisible}
        onRequestClose={closeImageGallery}
      >
        <View style={styles.galleryModalOverlay}>
          <View style={[styles.galleryModalContent, { backgroundColor: colors.white }]}>
            <View style={styles.galleryModalHeader}>
              <View>
                <Text style={[styles.galleryModalTitle, { color: colors.darkBlue }]}>
                  {selectedServiceForGallery?.businessName || 'Service Images'}
                </Text>
                <Text style={[styles.galleryModalSubtitle, { color: colors.textLight }]}>
                  {galleryImages.length} image{galleryImages.length !== 1 ? 's' : ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeImageGallery}
                style={[styles.galleryCloseButton, { backgroundColor: colors.darkBlue }]}
              >
                <Text style={styles.galleryCloseButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {loadingImages ? (
              <View style={styles.galleryLoadingContainer}>
                <ActivityIndicator size="large" color={colors.darkBlue} />
                <Text style={[styles.galleryLoadingText, { color: colors.textLight }]}>
                  Loading images...
                </Text>
              </View>
            ) : galleryImages.length === 0 ? (
              <View style={styles.galleryEmptyContainer}>
                <Text style={styles.galleryEmptyIcon}>📷</Text>
                <Text style={[styles.galleryEmptyTitle, { color: colors.darkBlue }]}>
                  No Images Found
                </Text>
                <Text style={[styles.galleryEmptyText, { color: colors.textLight }]}>
                  This service doesn't have any images yet.
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.galleryScrollView}>
                <View style={styles.galleryGrid}>
                  {galleryImages.map((image, index) => {
                    const imageUrl = image.url || image.path || '';
                    const caption = image.caption || `Image ${index + 1}`;
                    const takenAt = image.takenAt || image.createdAt || '';
                    
                    let locationText = '';
                    if (image.simpleAddress) {
                      locationText = image.simpleAddress;
                    } else if (image.locationAddress) {
                      locationText = image.locationAddress;
                    } else if (image.location?.address) {
                      locationText = image.location.address;
                    } else if (image.latitude && image.longitude) {
                      locationText = `📍 ${image.latitude.toFixed(4)}, ${image.longitude.toFixed(4)}`;
                    }

                    return (
                      <View key={image._id || `img-${index}`} style={styles.galleryImageCard}>
                        <Image
                          source={{ uri: imageUrl }}
                          style={styles.galleryImage}
                          resizeMode="cover"
                          onError={(e) => console.log('Image load error:', e.nativeEvent.error)}
                        />
                        <View style={styles.galleryImageInfo}>
                          <Text style={[styles.galleryImageCaption, { color: colors.darkBlue }]} numberOfLines={1}>
                            {caption}
                          </Text>
                          {locationText ? (
                            <Text style={[styles.galleryImageLocation, { color: colors.textLight }]} numberOfLines={1}>
                              📍 {locationText}
                            </Text>
                          ) : null}
                          {takenAt ? (
                            <Text style={[styles.galleryImageDate, { color: colors.textLight }]}>
                              📅 {new Date(takenAt).toLocaleDateString()}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            )}

            <View style={styles.galleryModalFooter}>
              <TouchableOpacity
                onPress={closeImageGallery}
                style={[styles.galleryFooterButton, { backgroundColor: colors.darkBlue }]}
              >
                <Text style={styles.galleryFooterButtonText}>Close Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.darkBlue} />
        <Text style={styles.loadingText}>Loading user data...</Text>
      </View>
    );
  }

  const renderDashboard = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.dashboardSection}>
        <Text style={styles.sectionTitle}>Dashboard Overview</Text>
        
        {stats && (
          <>
            <View style={styles.statsRow}>
              <TouchableOpacity 
                style={[styles.dashboardStatCard, { backgroundColor: colors.darkBlue }]}
                onPress={() => {
                  setUserFilter('all');
                  setActiveTab('users');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.statCardIconContainer}>
                  <Text style={styles.statCardIcon}>👥</Text>
                </View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>TOTAL USERS</Text>
                  <Text style={styles.statCardNumber}>{stats.totalUsers}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.dashboardStatCard, { backgroundColor: colors.darkBlue }]}
                onPress={() => {
                  setUserFilter('admin');
                  setActiveTab('users');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.statCardIconContainer}>
                  <Text style={styles.statCardIcon}>🛡️</Text>
                </View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>ADMINS</Text>
                  <Text style={styles.statCardNumber}>{stats.totalAdmins}</Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              <TouchableOpacity 
                style={[styles.dashboardStatCard, { backgroundColor: colors.darkBlue }]}
                onPress={() => {
                  setUserFilter('worker');
                  setActiveTab('users');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.statCardIconContainer}>
                  <Text style={styles.statCardIcon}>👷</Text>
                </View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>WORKERS</Text>
                  <Text style={styles.statCardNumber}>{stats.totalWorkers}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.dashboardStatCard, { backgroundColor: colors.darkBlue }]}
                onPress={() => setActiveTab('all-services')}
                activeOpacity={0.7}
              >
                <View style={styles.statCardIconContainer}>
                  <Text style={styles.statCardIcon}>📋</Text>
                </View>
                <View style={styles.statCardContent}>
                  <Text style={styles.statCardLabel}>SERVICES</Text>
                  <Text style={styles.statCardNumber}>{stats.totalServices}</Text>
                </View>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {stats && (
        <>
          <View style={styles.statsContainer}>
            <View style={[styles.statsBox, { borderTopColor: colors.darkBlue, borderTopWidth: 4 }]}>
              <Text style={[styles.statsBoxTitle, { color: colors.darkBlue }]}>📈 Services by Status</Text>
              {stats.servicesByStatus && stats.servicesByStatus.map((item: any, index: number) => (
                <View key={index} style={styles.statusItem}>
                  <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(item._id) }]}>
                    {item._id.toUpperCase()}
                  </Text>
                  <Text style={styles.statusCount}>{item.count}</Text>
                </View>
              ))}
            </View>

            <View style={[styles.statsBox, { borderTopColor: colors.darkBlue, borderTopWidth: 4 }]}>
              <Text style={[styles.statsBoxTitle, { color: colors.darkBlue }]}>👥 Services by Assignment</Text>
              <View style={styles.statusItem}>
                <Text style={[styles.statusBadge, { backgroundColor: colors.success }]}>
                  ASSIGNED
                </Text>
                <Text style={styles.statusCount}>{stats.assignedServices || 0}</Text>
              </View>
              <View style={styles.statusItem}>
                <Text style={[styles.statusBadge, { backgroundColor: colors.warning }]}>
                  UNASSIGNED
                </Text>
                <Text style={styles.statusCount}>{stats.unassignedServices || 0}</Text>
              </View>
              <View style={styles.statusItem}>
                <Text style={[styles.statusBadge, { backgroundColor: colors.success }]}>
                  ACTIVE
                </Text>
                <Text style={styles.statusCount}>{activeServices.length}</Text>
              </View>
            </View>
          </View>
        </>
      )}

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>🟢 Active Services</Text>
          <TouchableOpacity
            onPress={() => setActiveTab('active-services')}
            style={[styles.button, { backgroundColor: colors.darkBlue }]}
          >
            <Text style={styles.buttonText}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {activeServices.slice(0, 3).map((service) => (
          <View key={service._id} style={[styles.serviceCard, { borderLeftColor: colors.darkBlue }]}>
            <View style={styles.serviceHeader}>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceName}>{service.businessName}</Text>
                <Text style={styles.serviceType}>
                  {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                </Text>
                <Text style={styles.serviceUser}>
                  {service.createdBy?.username || 'Unknown'}
                  {service.assignedTo && (
                    <Text style={{ color: colors.darkBlue, fontWeight: '600' }}>
                      {' → '}{typeof service.assignedTo === 'object' ? service.assignedTo.username : 'Assigned'}
                    </Text>
                  )}
                </Text>
              </View>
              <Text style={[styles.statusBadge, { backgroundColor: colors.success }]}>
                ACTIVE
              </Text>
            </View>
            <Text style={styles.serviceDescription} numberOfLines={2}>
              {service.description}
            </Text>
          </View>
        ))}
        
        {activeServices.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No active services found</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderUsers = () => {
    const filteredUsers = getFilteredUsers();
    
    return (
      <ScrollView style={styles.scrollView}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            👥 User Management 
            {userFilter !== 'all' && ` - ${userFilter.toUpperCase()}S`}
          </Text>
          <View style={styles.headerRight}>
            <View style={styles.filterButtons}>
              <TouchableOpacity
                onPress={() => setUserFilter('all')}
                style={[
                  styles.filterButton,
                  userFilter === 'all' && { backgroundColor: colors.darkBlue }
                ]}
              >
                <Text style={[
                  styles.filterButtonText,
                  userFilter === 'all' && { color: colors.white }
                ]}>All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setUserFilter('admin')}
                style={[
                  styles.filterButton,
                  userFilter === 'admin' && { backgroundColor: colors.darkBlue }
                ]}
              >
                <Text style={[
                  styles.filterButtonText,
                  userFilter === 'admin' && { color: colors.white }
                ]}>Admins</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setUserFilter('worker')}
                style={[
                  styles.filterButton,
                  userFilter === 'worker' && { backgroundColor: colors.darkBlue }
                ]}
              >
                <Text style={[
                  styles.filterButtonText,
                  userFilter === 'worker' && { color: colors.white }
                ]}>Workers</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setUserFilter('client')}
                style={[
                  styles.filterButton,
                  userFilter === 'client' && { backgroundColor: colors.darkBlue }
                ]}
              >
                <Text style={[
                  styles.filterButtonText,
                  userFilter === 'client' && { color: colors.white }
                ]}>Clients</Text>
              </TouchableOpacity>
            </View>
            <AddUserForm 
              onUserAdded={() => {
                fetchUsers();
                setAddServiceKey(prev => prev + 1);
              }} 
              colors={colors} 
            />
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.darkBlue} />
            <Text style={styles.loadingText}>Loading users...</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View style={styles.tableWrapper}>
              <View style={styles.tableContainer}>
                <View style={styles.tableHeader}>
                  <View style={[styles.tableHeaderCell, { width: 150 }]}>
                    <Text style={styles.tableHeaderText}>User</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 200 }]}>
                    <Text style={styles.tableHeaderText}>Email</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 100 }]}>
                    <Text style={styles.tableHeaderText}>Role</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 120 }]}>
                    <Text style={styles.tableHeaderText}>Contact</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 150 }]}>
                    <Text style={styles.tableHeaderText}>Business</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 100 }]}>
                    <Text style={styles.tableHeaderText}>Created</Text>
                  </View>
                  <View style={[styles.tableHeaderCell, { width: 180 }]}>
                    <Text style={styles.tableHeaderText}>Actions</Text>
                  </View>
                </View>
                {filteredUsers.map((userItem) => (
                  <View key={userItem._id} style={styles.tableRow}>
                    <View style={[styles.tableCell, { width: 150 }]}>
                      <Text style={styles.userName}>{userItem.username}</Text>
                      {isMobile && (
                        <>
                          <Text style={styles.userEmail}>{userItem.email}</Text>
                          {userItem.contactNumber && (
                            <Text style={styles.userContact}>📞 {userItem.contactNumber}</Text>
                          )}
                        </>
                      )}
                    </View>
                    <View style={[styles.tableCell, { width: 200 }]}>
                      <Text style={styles.tableCellText}>{userItem.email}</Text>
                    </View>
                    <View style={[styles.tableCell, { width: 100 }]}>
                      <Text style={[styles.roleBadge, { backgroundColor: getRoleColor(userItem.role) }]}>
                        {formatRoleName(userItem.role)}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, { width: 120 }]}>
                      <Text style={styles.tableCellText}>
                        {userItem.contactNumber ? (
                          <Text style={{ color: colors.darkBlue, fontWeight: '600' }}>
                            📞 {userItem.contactNumber}
                          </Text>
                        ) : '-'}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, { width: 150 }]}>
                      <Text style={styles.tableCellText}>{userItem.businessName || '-'}</Text>
                    </View>
                    <View style={[styles.tableCell, { width: 100 }]}>
                      <Text style={styles.tableCellText}>
                        {new Date(userItem.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={[styles.tableCell, { width: 180 }]}>
                      <View style={styles.actionButtons}>
                        <EditUserForm user={userItem} onUserUpdated={fetchUsers} colors={colors} />
                        <TouchableOpacity
                          onPress={() => deleteUser(userItem._id)}
                          style={[styles.button, styles.deleteButton]}
                          disabled={userItem._id === user._id}
                        >
                          <Text style={styles.buttonText}>🗑️ Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        )}
        
        {filteredUsers.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No {userFilter !== 'all' ? userFilter + 's' : 'users'} found</Text>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderAllServices = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>📋 All Services</Text>
        <TouchableOpacity
          onPress={fetchAllServices}
          style={[styles.button, { backgroundColor: colors.darkBlue }]}
        >
          <Text style={styles.buttonText}>🔄 Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.darkBlue} />
          <Text style={styles.loadingText}>Loading services...</Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View style={styles.tableWrapper}>
            <View style={styles.tableContainer}>
              <View style={styles.tableHeader}>
                <View style={[styles.tableHeaderCell, { width: 180 }]}>
                  <Text style={styles.tableHeaderText}>Business</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 120 }]}>
                  <Text style={styles.tableHeaderText}>Service Type</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 80 }]}>
                  <Text style={styles.tableHeaderText}>Qty</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 100 }]}>
                  <Text style={styles.tableHeaderText}>Duration</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 100 }]}>
                  <Text style={styles.tableHeaderText}>Start Date</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 100 }]}>
                  <Text style={styles.tableHeaderText}>End Date</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 100 }]}>
                  <Text style={styles.tableHeaderText}>Status</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 200 }]}>
                  <Text style={styles.tableHeaderText}>Assigned To</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 80 }]}>
                  <Text style={styles.tableHeaderText}>Images</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 100 }]}>
                  <Text style={styles.tableHeaderText}>Actions</Text>
                </View>
              </View>
              {allServices.map((service) => (
                <View key={service._id} style={styles.tableRow}>
                  <View style={[styles.tableCell, { width: 180 }]}>
                    <Text style={[styles.tableCellText, styles.businessName]}>{service.businessName}</Text>
                  </View>
                  <View style={[styles.tableCell, { width: 120 }]}>
                    <Text style={styles.tableCellText}>
                      {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                    </Text>
                  </View>
                  <View style={[styles.tableCell, { width: 80 }]}>
                    <Text style={[styles.quantityBadge, { backgroundColor: colors.darkBlue, color: colors.white }]}>{service.quantity || '0'}</Text>
                  </View>
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <Text style={styles.tableCellText}>
                      {calculateDuration(service.startDate, service.endDate)}
                    </Text>
                  </View>
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <Text style={styles.tableCellText}>
                      {service.startDate ? new Date(service.startDate).toLocaleDateString() : 'N/A'}
                    </Text>
                  </View>
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <Text style={styles.tableCellText}>
                      {service.endDate ? new Date(service.endDate).toLocaleDateString() : 'N/A'}
                    </Text>
                  </View>
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(service.status) }]}>
                      {service.status.toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.tableCell, { width: 200 }]}>
                    {service.assignedTo ? (
                      <View>
                        <Text style={styles.assignedName}>
                          {typeof service.assignedTo === 'object' 
                            ? service.assignedTo.username 
                            : 'Assigned'}
                        </Text>
                        {!isMobile && typeof service.assignedTo === 'object' && (
                          <Text style={styles.assignedEmail}>{service.assignedTo.email}</Text>
                        )}
                        <TouchableOpacity
                          onPress={() => unassignService(service._id)}
                          style={[styles.button, styles.warningButton, { marginTop: 4 }]}
                        >
                          <Text style={styles.buttonText}>Unassign</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          setAssigningService(service);
                          setIsModalVisible(true);
                        }}
                        style={[styles.button, { backgroundColor: colors.darkBlue }]}
                      >
                        <Text style={styles.buttonText}>Assign Worker</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={[styles.tableCell, { width: 80 }]}>
                    <TouchableOpacity
                      onPress={() => handleImageClick(service)}
                      style={styles.imageCountButton}
                    >
                      <Text style={[
                        styles.imageCount,
                        { 
                          backgroundColor: (service.images?.length || 0) > 0 ? colors.darkBlue : colors.textLight,
                          color: colors.white
                        }
                      ]}>
                        {service.images?.length || 0}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <TouchableOpacity
                      onPress={() => deleteService(service._id)}
                      style={[styles.button, styles.deleteButton]}
                    >
                      <Text style={styles.buttonText}>🗑️ Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      )}
    </ScrollView>
  );

  const renderActiveServices = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>🟢 Active Services</Text>
        <View style={styles.headerRight}>
          <Text style={[styles.activeCount, { backgroundColor: colors.darkBlue, color: colors.white }]}>{activeServices.length} Active</Text>
          <TouchableOpacity
            onPress={fetchActiveServices}
            style={[styles.button, { backgroundColor: colors.darkBlue }]}
          >
            <Text style={styles.buttonText}>🔄 Refresh</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.darkBlue} />
          <Text style={styles.loadingText}>Loading active services...</Text>
        </View>
      ) : activeServices.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No active services found</Text>
        </View>
      ) : (
        activeServices.map((service) => (
          <View key={service._id} style={[styles.serviceDetailCard, { borderLeftColor: colors.darkBlue }]}>
            <View style={styles.serviceDetailHeader}>
              <View style={styles.serviceDetailInfo}>
                <Text style={styles.serviceDetailName}>{service.businessName}</Text>
                <Text style={styles.serviceDetailType}>
                  <Text style={styles.boldText}>Service:</Text>{' '}
                  {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                </Text>
                <Text style={styles.serviceDetailCreator}>
                  <Text style={styles.boldText}>Created by:</Text> {service.createdBy?.username || 'Unknown'}
                  {!isMobile && service.createdBy?.email && ` (${service.createdBy.email})`}
                </Text>
                {service.assignedTo && (
                  <Text style={[styles.serviceDetailCreator, { color: colors.darkBlue }]}>
                    <Text style={styles.boldText}>Assigned to:</Text> {
                      typeof service.assignedTo === 'object' 
                        ? service.assignedTo.username 
                        : 'Worker'
                    }
                    {!isMobile && typeof service.assignedTo === 'object' && ` (${service.assignedTo.email})`}
                  </Text>
                )}
              </View>
              <View style={styles.serviceDetailBadges}>
                <Text style={[styles.statusBadge, { backgroundColor: colors.success }]}>
                  ACTIVE
                </Text>
                <TouchableOpacity
                  onPress={() => handleImageClick(service)}
                  style={styles.imageCountButton}
                >
                  <Text style={[
                    styles.imageCountBadge,
                    { 
                      backgroundColor: (service.images?.length || 0) > 0 ? colors.darkBlue : colors.textLight,
                      color: colors.white
                    }
                  ]}>
                    {service.images?.length || 0} images
                  </Text>
                </TouchableOpacity>
                {!service.assignedTo && (
                  <TouchableOpacity
                    onPress={() => {
                      setAssigningService(service);
                      setIsModalVisible(true);
                    }}
                    style={[styles.button, { backgroundColor: colors.darkBlue }, { marginTop: 4 }]}
                  >
                    <Text style={styles.buttonText}>Assign Worker</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={styles.serviceDetailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Quantity:</Text>
                <Text style={styles.detailValue}>{service.quantity || '0'}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Duration:</Text>
                <Text style={styles.detailValue}>
                  {calculateDuration(service.startDate, service.endDate)}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Start Date:</Text>
                <Text style={styles.detailValue}>
                  {service.startDate ? new Date(service.startDate).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>End Date:</Text>
                <Text style={styles.detailValue}>
                  {service.endDate ? new Date(service.endDate).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
            </View>

            <Text style={styles.serviceDescription}>{service.description}</Text>

            <View style={styles.serviceFooter}>
              <Text style={styles.serviceFooterText}>
                <Text style={styles.boldText}>Location:</Text> {service.location?.address || 'Auto location'}
              </Text>
              <Text style={styles.serviceFooterText}>
                <Text style={styles.boldText}>Created:</Text> {new Date(service.createdAt).toLocaleDateString()}
              </Text>
              <View style={styles.footerActions}>
                {service.assignedTo && (
                  <TouchableOpacity
                    onPress={() => unassignService(service._id)}
                    style={[styles.button, styles.warningButton]}
                  >
                    <Text style={styles.buttonText}>Unassign</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => deleteService(service._id)}
                  style={[styles.button, styles.deleteButton]}
                >
                  <Text style={styles.buttonText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );

  const renderAddService = () => (
    <ScrollView style={styles.scrollView}>
      <Text style={styles.sectionTitle}>➕ Add New Service</Text>
      <AddService
        key={addServiceKey}
        onSuccess={() => {
          setActiveTab('all-services');
          setMessage('Service created successfully!');
          fetchUsers();
        }}
      />
    </ScrollView>
  );

  const renderWorkerDetails = () => {
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.workerDetailsContainer}>
        <Text style={styles.sectionTitle}>👷 Worker Details</Text>
        <View style={styles.workerDetailsWrapper}>
          <WorkerDetails
            colors={colors}
            isMobile={isMobile}
          />
        </View>
      </ScrollView>
    );
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'all-services', label: 'All Services', icon: '📋' },
    { id: 'active-services', label: 'Active Services', icon: '🟢' },
    { id: 'add-service', label: 'Add Service', icon: '➕' },
    { id: 'worker-details', label: 'Worker Details', icon: '👷' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'users': return renderUsers();
      case 'all-services': return renderAllServices();
      case 'active-services': return renderActiveServices();
      case 'add-service': return renderAddService();
      case 'worker-details': return renderWorkerDetails();
      default: return renderDashboard();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      
      <Modal
        animationType="slide"
        transparent={true}
        visible={sidebarOpen && isMobile}
        onRequestClose={() => setSidebarOpen(false)}
      >
        <View style={styles.sidebarModalContainer}>
          <View style={[styles.sidebarModal, { backgroundColor: colors.primary }]}>
            <View style={styles.sidebarModalHeader}>
              <Text style={styles.sidebarModalTitle}>Admin Panel</Text>
              <Text style={styles.sidebarModalSubtitle}>{user.username}</Text>
              <TouchableOpacity
                onPress={() => setSidebarOpen(false)}
                style={styles.sidebarModalClose}
              >
                <Text style={styles.sidebarModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sidebarModalNav}>
              {navItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.sidebarModalNavItem,
                    activeTab === item.id && { backgroundColor: colors.darkBlue }
                  ]}
                  onPress={() => {
                    setActiveTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                >
                  <Text style={[
                    styles.sidebarModalNavIcon,
                    activeTab === item.id && { color: colors.primary }
                  ]}>
                    {item.icon}
                  </Text>
                  <Text style={[
                    styles.sidebarModalNavText,
                    activeTab === item.id && { color: colors.primary, fontWeight: '700' }
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.sidebarModalFooter}>
              <Text style={styles.sidebarModalFooterText}>© {new Date().getFullYear()} Admin Panel</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.sidebarModalOverlay}
            onPress={() => setSidebarOpen(false)}
          />
        </View>
      </Modal>

      {!isMobile && (
        <View style={[styles.sidebar, { backgroundColor: colors.primary }]}>
          <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarTitle}>Admin Panel</Text>
            <Text style={styles.sidebarSubtitle}>{user.username}</Text>
          </View>
          <ScrollView style={styles.sidebarNav}>
            {navItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.navItem,
                  activeTab === item.id && { backgroundColor: colors.darkBlue }
                ]}
                onPress={() => setActiveTab(item.id as any)}
              >
                <Text style={[
                  styles.navIcon,
                  activeTab === item.id && { color: colors.primary }
                ]}>
                  {item.icon}
                </Text>
                <Text style={[
                  styles.navText,
                  activeTab === item.id && { color: colors.primary, fontWeight: '700' }
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View style={styles.sidebarFooter}>
            <Text style={styles.sidebarFooterText}>© {new Date().getFullYear()} Admin Panel</Text>
          </View>
        </View>
      )}

      <View style={styles.mainContent}>
        {isMobile && (
          <View style={styles.mobileHeader}>
            <TouchableOpacity
              onPress={() => setSidebarOpen(true)}
              style={[styles.menuButton, { backgroundColor: colors.darkBlue }]}
            >
              <Text style={styles.menuButtonText}>☰</Text>
            </TouchableOpacity>
            <View style={styles.mobileHeaderRight}>
              <Text style={styles.mobileHeaderTitle}>Admin</Text>
              <TouchableOpacity
                onPress={handleLogout}
                style={[styles.mobileLogoutButton, { backgroundColor: colors.danger }]}
              >
                <Text style={styles.mobileLogoutButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {message ? (
          <View style={[
            styles.message,
            message.includes('✅') || message.includes('success') ? styles.successMessage : styles.errorMessage
          ]}>
            <Text style={styles.messageText}>{message}</Text>
            <TouchableOpacity onPress={() => setMessage('')}>
              <Text style={styles.closeMessage}>×</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.content}>
          {renderContent()}
        </View>
      </View>

      <Modal
        animationType="fade"
        transparent={true}
        visible={isModalVisible && assigningService !== null}
        onRequestClose={() => {
          setIsModalVisible(false);
          setAssigningService(null);
          setSelectedWorker('');
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { borderColor: colors.darkBlue, borderWidth: 2 }]}>
            <Text style={[styles.modalTitle, { color: colors.darkBlue }]}>Assign Service to Worker</Text>
            <Text style={styles.modalText}>
              Service: <Text style={styles.boldText}>{assigningService?.businessName}</Text>
            </Text>
            <Text style={styles.modalText}>Select a worker to assign this service:</Text>
            
            <View style={styles.selectContainer}>
              <ScrollView style={styles.selectOptions}>
                {availableWorkers.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateText}>No available workers found</Text>
                  </View>
                ) : (
                  availableWorkers.map(worker => (
                    <TouchableOpacity
                      key={worker._id}
                      style={[
                        styles.selectOption,
                        selectedWorker === worker._id && { backgroundColor: colors.darkBlue + '40' }
                      ]}
                      onPress={() => setSelectedWorker(worker._id)}
                    >
                      <Text style={[
                        styles.selectOptionText,
                        selectedWorker === worker._id && { color: colors.darkBlue, fontWeight: '700' }
                      ]}>
                        {worker.username} {worker.email ? `(${worker.email})` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => {
                  setIsModalVisible(false);
                  setAssigningService(null);
                  setSelectedWorker('');
                }}
                style={[styles.button, { backgroundColor: colors.textLight }]}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (assigningService && selectedWorker) {
                    assignService(assigningService._id, selectedWorker);
                  } else {
                    Alert.alert('Error', 'Please select a worker');
                  }
                }}
                disabled={!selectedWorker || loading}
                style={[
                  styles.button,
                  { backgroundColor: selectedWorker && !loading ? colors.darkBlue : colors.textLight }
                ]}
              >
                <Text style={[
                  styles.buttonText,
                  { color: selectedWorker && !loading ? colors.white : colors.white }
                ]}>
                  {loading ? 'Assigning...' : 'Assign Service'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {renderImageGalleryModal()}
    </SafeAreaView>
  );
};

const AddUserForm: React.FC<{ onUserAdded: () => void; colors: any }> = ({ onUserAdded, colors }) => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    contactNumber: '',
    role: 'user' as 'user' | 'client' | 'admin',
    businessName: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const screenWidth = Dimensions.get('window').width;
  const isMobile = screenWidth < 768;

  const handleSubmit = async () => {
    if (!formData.username.trim()) {
      setMessage('Username is required');
      return;
    }
    if (!formData.email.trim()) {
      setMessage('Email is required');
      return;
    }
    if (!formData.password.trim() || formData.password.length < 6) {
      setMessage('Password must be at least 6 characters');
      return;
    }
    if (formData.role === 'client' && !formData.businessName.trim()) {
      setMessage('Business name is required for client role');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const userData: any = {
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        contactNumber: formData.contactNumber.trim() || undefined,
        role: formData.role,
      };

      if (formData.role === 'client') {
        userData.businessName = formData.businessName.trim();
      }

      console.log('📝 Submitting user data:', { ...userData, password: '***' });
      
      const response = await api.admin.createUser(userData);
      console.log('📥 Create user response:', response);
      
      if (response && response.success) {
        setMessage('✅ User created successfully!');
        setFormData({
          username: '',
          email: '',
          password: '',
          contactNumber: '',
          role: 'user',
          businessName: '',
        });
        
        setTimeout(() => {
          setShowForm(false);
          setMessage('');
          onUserAdded();
        }, 1500);
      } else {
        setMessage('❌ Error: ' + (response?.message || 'Unknown error'));
      }
    } catch (error: any) {
      console.error('❌ Error creating user:', error);
      setMessage('❌ Error: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (!showForm) {
    return (
      <TouchableOpacity
        onPress={() => setShowForm(true)}
        style={[
          styles.button, 
          { 
            backgroundColor: colors.darkBlue,
            width: isMobile ? '100%' : 'auto',
            marginBottom: isMobile ? 10 : 0,
            paddingVertical: isMobile ? 12 : 8,
          }
        ]}
      >
        <Text style={[styles.buttonText, { color: colors.white, fontSize: isMobile ? 14 : 13 }]}>
          👤 Add User
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showForm}
      onRequestClose={() => setShowForm(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[
          styles.modalContent, 
          { 
            borderColor: colors.darkBlue,
            borderWidth: 2,
            width: isMobile ? '95%' : '90%',
            maxWidth: isMobile ? '100%' : 500,
            maxHeight: isMobile ? '90%' : '80%',
            padding: isMobile ? 16 : 24,
          }
        ]}>
          <ScrollView 
            showsVerticalScrollIndicator={true}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.darkBlue, fontSize: isMobile ? 20 : 22 }]}>
                Add New User
              </Text>
              <TouchableOpacity
                onPress={() => setShowForm(false)}
                style={styles.modalCloseButton}
              >
                <Text style={[styles.modalCloseText, { fontSize: isMobile ? 20 : 24 }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {message ? (
              <View style={[
                styles.message,
                message.includes('✅') ? styles.successMessage : styles.errorMessage,
                { marginBottom: isMobile ? 12 : 16 }
              ]}>
                <Text style={[styles.messageText, { fontSize: isMobile ? 13 : 14 }]}>{message}</Text>
              </View>
            ) : null}
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Username *</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Enter username"
                placeholderTextColor="#718096"
                value={formData.username}
                onChangeText={(text) => setFormData({ ...formData, username: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Email *</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Enter email"
                placeholderTextColor="#718096"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Password * (min 6 characters)</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Enter password"
                placeholderTextColor="#718096"
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
                secureTextEntry
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Contact Number</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Enter contact number"
                placeholderTextColor="#718096"
                value={formData.contactNumber}
                onChangeText={(text) => setFormData({ ...formData, contactNumber: text })}
                keyboardType="phone-pad"
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Select Role *</Text>
              <View style={[
                styles.roleOptions, 
                { 
                  flexDirection: isMobile ? 'column' : 'row',
                  gap: isMobile ? 8 : 10
                }
              ]}>
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'user' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { 
                      width: isMobile ? '100%' : 'auto',
                      marginRight: isMobile ? 0 : 8,
                      marginBottom: isMobile ? 0 : 0,
                      paddingVertical: isMobile ? 12 : 10,
                    }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'user', businessName: '' })}
                >
                  <Text style={[
                    formData.role === 'user' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText,
                    { fontSize: isMobile ? 14 : 13 }
                  ]}>
                    👤 Worker
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'client' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { 
                      width: isMobile ? '100%' : 'auto',
                      marginRight: isMobile ? 0 : 8,
                      marginBottom: isMobile ? 0 : 0,
                      paddingVertical: isMobile ? 12 : 10,
                    }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'client' })}
                >
                  <Text style={[
                    formData.role === 'client' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText,
                    { fontSize: isMobile ? 14 : 13 }
                  ]}>
                    🏢 Client
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'admin' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { 
                      width: isMobile ? '100%' : 'auto',
                      paddingVertical: isMobile ? 12 : 10,
                    }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'admin', businessName: '' })}
                >
                  <Text style={[
                    formData.role === 'admin' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText,
                    { fontSize: isMobile ? 14 : 13 }
                  ]}>
                    🛡️ Admin
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {formData.role === 'client' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Business Name *</Text>
                <TextInput
                  style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                  placeholder="Enter business name"
                  placeholderTextColor="#718096"
                  value={formData.businessName}
                  onChangeText={(text) => setFormData({ ...formData, businessName: text })}
                />
              </View>
            )}

            {formData.role === 'admin' && (
              <View style={[styles.noteContainer, { marginVertical: isMobile ? 10 : 12 }]}>
                <Text style={[styles.noteText, { color: colors.info, fontSize: isMobile ? 12 : 13 }]}>
                  ⚡ Admin users have full access to manage all users and services.
                </Text>
              </View>
            )}
            
            <View style={[styles.formButtons, { flexDirection: isMobile ? 'column' : 'row', gap: 10 }]}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading}
                style={[
                  styles.button,
                  { 
                    backgroundColor: loading ? colors.textLight : colors.darkBlue,
                    width: isMobile ? '100%' : '48%',
                    paddingVertical: isMobile ? 14 : 12,
                  }
                ]}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text style={[styles.buttonText, { color: colors.white, fontSize: isMobile ? 15 : 14 }]}>
                    Create User
                  </Text>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => setShowForm(false)}
                style={[
                  styles.button, 
                  { 
                    backgroundColor: colors.textLight,
                    width: isMobile ? '100%' : '48%',
                    paddingVertical: isMobile ? 14 : 12,
                  }
                ]}
              >
                <Text style={[styles.buttonText, { fontSize: isMobile ? 15 : 14 }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const EditUserForm: React.FC<{ user: User; onUserUpdated: () => void; colors: any }> = ({ user, onUserUpdated, colors }) => {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    username: user.username,
    email: user.email || '',
    contactNumber: user.contactNumber || '',
    role: user.role as 'user' | 'client' | 'admin',
    businessName: user.businessName || '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const screenWidth = Dimensions.get('window').width;
  const isMobile = screenWidth < 768;

  const handleSubmit = async () => {
    setLoading(true);
    setMessage('');

    try {
      const userData: any = {
        username: formData.username,
        email: formData.email,
        contactNumber: formData.contactNumber,
        role: formData.role,
        isActive: true
      };

      if (formData.role === 'client') {
        if (!formData.businessName) {
          setMessage('Business name is required for client role');
          setLoading(false);
          return;
        }
        userData.businessName = formData.businessName;
      }
      
      const response = await api.admin.updateUser(user._id, userData);
      if (response.success) {
        setMessage('User updated successfully!');
        setTimeout(() => {
          setShowForm(false);
          onUserUpdated();
        }, 1500);
      } else {
        setMessage('Error updating user: ' + (response.message || 'Unknown error'));
      }
    } catch (error: any) {
      setMessage('Error updating user: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (!showForm) {
    return (
      <TouchableOpacity
        onPress={() => setShowForm(true)}
        style={[styles.button, { backgroundColor: colors.darkBlue, paddingHorizontal: isMobile ? 10 : 12 }]}
      >
        <Text style={[styles.buttonText, { fontSize: isMobile ? 12 : 13, color: colors.white }]}>✏️ Edit</Text>
      </TouchableOpacity>
    );
  }

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={showForm}
      onRequestClose={() => setShowForm(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { borderColor: colors.darkBlue, borderWidth: 2, width: isMobile ? '95%' : '90%', maxWidth: isMobile ? '100%' : 500, padding: isMobile ? 16 : 24 }]}>
          <ScrollView showsVerticalScrollIndicator={true} contentContainerStyle={{ flexGrow: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.darkBlue, fontSize: isMobile ? 20 : 22 }]}>Edit User</Text>
              <TouchableOpacity onPress={() => setShowForm(false)} style={styles.modalCloseButton}>
                <Text style={[styles.modalCloseText, { fontSize: isMobile ? 20 : 24 }]}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {message ? (
              <View style={[styles.message, message.includes('success') ? styles.successMessage : styles.errorMessage, { marginBottom: isMobile ? 12 : 16 }]}>
                <Text style={[styles.messageText, { fontSize: isMobile ? 13 : 14 }]}>{message}</Text>
              </View>
            ) : null}
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Username</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Username"
                value={formData.username}
                onChangeText={(text) => setFormData({ ...formData, username: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Email</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Email"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Contact Number</Text>
              <TextInput
                style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                placeholder="Contact Number"
                value={formData.contactNumber}
                onChangeText={(text) => setFormData({ ...formData, contactNumber: text })}
                keyboardType="phone-pad"
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Select Role</Text>
              <View style={[styles.roleOptions, { flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 8 : 10 }]}>
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'user' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { width: isMobile ? '100%' : 'auto', marginRight: isMobile ? 0 : 8, paddingVertical: isMobile ? 12 : 10 }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'user', businessName: '' })}
                >
                  <Text style={[formData.role === 'user' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText, { fontSize: isMobile ? 14 : 13 }]}>
                    👤 Worker
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'client' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { width: isMobile ? '100%' : 'auto', marginRight: isMobile ? 0 : 8, paddingVertical: isMobile ? 12 : 10 }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'client' })}
                >
                  <Text style={[formData.role === 'client' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText, { fontSize: isMobile ? 14 : 13 }]}>
                    🏢 Client
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    formData.role === 'admin' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue },
                    { width: isMobile ? '100%' : 'auto', paddingVertical: isMobile ? 12 : 10 }
                  ]}
                  onPress={() => setFormData({ ...formData, role: 'admin', businessName: '' })}
                >
                  <Text style={[formData.role === 'admin' ? { color: colors.white, fontWeight: '600' } : styles.roleOptionText, { fontSize: isMobile ? 14 : 13 }]}>
                    🛡️ Admin
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {formData.role === 'client' && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { fontSize: isMobile ? 13 : 14 }]}>Business Name *</Text>
                <TextInput
                  style={[styles.input, { fontSize: isMobile ? 14 : 15, padding: isMobile ? 12 : 14 }]}
                  placeholder="Business Name"
                  value={formData.businessName}
                  onChangeText={(text) => setFormData({ ...formData, businessName: text })}
                />
              </View>
            )}

            {formData.role === 'admin' && (
              <View style={[styles.noteContainer, { marginVertical: isMobile ? 10 : 12 }]}>
                <Text style={[styles.noteText, { color: colors.info, fontSize: isMobile ? 12 : 13 }]}>
                  ⚡ Admin users have full access to manage all users and services.
                </Text>
              </View>
            )}
            
            <View style={[styles.modalButtons, { flexDirection: isMobile ? 'column' : 'row', gap: 10 }]}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading}
                style={[
                  styles.button,
                  { 
                    backgroundColor: loading ? colors.textLight : colors.darkBlue,
                    width: isMobile ? '100%' : '48%',
                    paddingVertical: isMobile ? 14 : 12,
                  }
                ]}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text style={[styles.buttonText, { fontSize: isMobile ? 15 : 14, color: colors.white }]}>Update User</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowForm(false)}
                style={[
                  styles.button, 
                  { 
                    backgroundColor: colors.textLight,
                    width: isMobile ? '100%' : '48%',
                    paddingVertical: isMobile ? 14 : 12,
                  }
                ]}
              >
                <Text style={[styles.buttonText, { fontSize: isMobile ? 15 : 14 }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F2ED',
    flexDirection: 'row',
  },
  scrollView: {
    flex: 1,
  },
  workerDetailsContainer: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  workerDetailsWrapper: {
    flex: 1,
    minHeight: 500,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#01311F',
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F3F2ED',
    borderWidth: 1,
    borderColor: '#01311F',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#01311F',
  },
  activeCount: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 14,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: 180,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 5,
    marginHorizontal: 4,
  },
  statIcon: {
    fontSize: 28,
    marginBottom: 10,
    color: '#ffffff',
  },
  statLabel: {
    fontSize: 13,
    opacity: 0.9,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 6,
    textAlign: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 24,
    marginBottom: 28,
  },
  statsBox: {
    flex: 1,
    minWidth: 300,
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statsBoxTitle: {
    marginBottom: 18,
    fontSize: 16,
    fontWeight: '600',
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    padding: 12,
    backgroundColor: '#F3F2ED',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    overflow: 'hidden',
  },
  statusCount: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#01311F',
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
    gap: 12,
  },
  cardTitle: {
    color: '#01311F',
    fontSize: 16,
    fontWeight: '600',
  },
  serviceCard: {
    backgroundColor: '#f0fff4',
    padding: 18,
    borderRadius: 10,
    marginBottom: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    marginBottom: 4,
    color: '#01311F',
    fontSize: 15,
    fontWeight: '600',
  },
  serviceType: {
    marginBottom: 4,
    color: '#718096',
    fontSize: 14,
    fontWeight: '500',
  },
  serviceUser: {
    color: '#718096',
    fontSize: 13,
  },
  serviceDescription: {
    marginTop: 6,
    color: '#718096',
    fontSize: 14,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
    color: '#718096',
    backgroundColor: '#F3F2ED',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  emptyStateText: {
    fontSize: 14,
    color: '#718096',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    color: '#718096',
    fontSize: 15,
  },
  tableWrapper: {
    minWidth: '100%',
  },
  tableContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#ffffff',
    minWidth: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#01311F',
    minWidth: '100%',
  },
  tableHeaderCell: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'flex-start',
    borderRightWidth: 1,
    borderRightColor: '#1a4731',
  },
  tableHeaderText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'left',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    minWidth: '100%',
  },
  tableCell: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'flex-start',
    borderRightWidth: 1,
    borderRightColor: '#f0f0f0',
  },
  tableCellText: {
    fontSize: 14,
    color: '#2d3748',
    textAlign: 'left',
  },
  userName: {
    fontWeight: '600',
    color: '#01311F',
    fontSize: 14,
  },
  userEmail: {
    fontSize: 11,
    color: '#718096',
  },
  userContact: {
    fontSize: 11,
    color: '#718096',
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    overflow: 'hidden',
    minWidth: 80,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  deleteButton: {
    backgroundColor: '#e53e3e',
  },
  warningButton: {
    backgroundColor: '#d69e2e',
  },
  successButton: {
    backgroundColor: '#38a169',
  },
  businessName: {
    fontWeight: '600',
    color: '#01311F',
    fontSize: 14,
  },
  quantityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 40,
  },
  assignedName: {
    fontWeight: '600',
    color: '#01311F',
    fontSize: 14,
    marginBottom: 4,
  },
  assignedEmail: {
    fontSize: 12,
    color: '#718096',
    marginBottom: 8,
  },
  imageCount: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 40,
  },
  imageCountButton: {
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceDetailCard: {
    backgroundColor: '#f0fff4',
    padding: 18,
    borderRadius: 10,
    marginBottom: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  serviceDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 12,
  },
  serviceDetailInfo: {
    flex: 1,
  },
  serviceDetailName: {
    marginBottom: 6,
    color: '#01311F',
    fontSize: 18,
    fontWeight: '700',
  },
  serviceDetailType: {
    marginBottom: 6,
    color: '#718096',
    fontSize: 15,
    fontWeight: '600',
  },
  serviceDetailCreator: {
    color: '#718096',
    fontSize: 14,
  },
  boldText: {
    fontWeight: '700',
  },
  serviceDetailBadges: {
    flexDirection: 'column',
    gap: 4,
    alignItems: 'flex-end',
  },
  imageCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  serviceDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#F3F2ED',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  detailItem: {
    flex: 1,
    minWidth: 200,
  },
  detailLabel: {
    color: '#01311F',
    fontSize: 13,
    fontWeight: '700',
  },
  detailValue: {
    color: '#2d3748',
    fontWeight: '600',
    fontSize: 14,
  },
  serviceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    padding: 12,
    backgroundColor: '#F3F2ED',
    borderRadius: 6,
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  serviceFooterText: {
    fontWeight: '600',
    color: '#01311F',
    fontSize: 13,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  
  sidebarModalContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebarModal: {
    width: 280,
    height: '100%',
    backgroundColor: '#01311F',
  },
  sidebarModalHeader: {
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#C6AA58',
    position: 'relative',
  },
  sidebarModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  sidebarModalSubtitle: {
    fontSize: 14,
    color: '#d4b96a',
  },
  sidebarModalClose: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarModalCloseText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  sidebarModalNav: {
    flex: 1,
    padding: 16,
  },
  sidebarModalNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 8,
    marginBottom: 4,
    gap: 12,
  },
  sidebarModalNavIcon: {
    fontSize: 18,
    color: '#ffffff',
    width: 24,
    textAlign: 'center',
  },
  sidebarModalNavText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
    flex: 1,
  },
  sidebarModalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#C6AA58',
  },
  sidebarModalFooterText: {
    color: 'rgba(212, 185, 106, 0.8)',
    fontSize: 12,
    textAlign: 'center',
  },
  sidebarModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  
  sidebar: {
    width: 250,
    height: '100%',
    backgroundColor: '#01311F',
  },
  sidebarHeader: {
    padding: 20,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#C6AA58',
    marginBottom: 20,
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  sidebarSubtitle: {
    fontSize: 14,
    color: '#d4b96a',
  },
  sidebarNav: {
    flex: 1,
    paddingHorizontal: 16,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 8,
    marginBottom: 4,
    gap: 12,
  },
  navIcon: {
    fontSize: 18,
    color: '#ffffff',
    width: 24,
    textAlign: 'center',
  },
  navText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
  },
  sidebarFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#C6AA58',
  },
  sidebarFooterText: {
    color: 'rgba(212, 185, 106, 0.8)',
    fontSize: 12,
    textAlign: 'center',
  },
  
  mainContent: {
    flex: 1,
    backgroundColor: '#F3F2ED',
  },
  
  mobileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButtonText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '600',
  },
  mobileHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mobileHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#01311F',
  },
  mobileLogoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#e53e3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileLogoutButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  
  message: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
    marginHorizontal: 24,
    marginTop: 16,
    borderWidth: 2,
    fontSize: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: '600',
  },
  successMessage: {
    backgroundColor: '#d1fae5',
    borderColor: '#a7f3d0',
  },
  errorMessage: {
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
  },
  messageText: {
    flex: 1,
  },
  closeMessage: {
    color: 'inherit',
    fontSize: 18,
    fontWeight: 'bold',
    width: 24,
    height: 24,
    textAlign: 'center',
    lineHeight: 24,
  },
  
  content: {
    flex: 1,
    padding: 24,
    backgroundColor: '#ffffff',
    margin: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(1, 49, 31, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    width: '90%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.2,
    shadowRadius: 40,
    elevation: 10,
  },
  modalTitle: {
    marginBottom: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  modalText: {
    marginBottom: 20,
    color: '#718096',
    fontSize: 14,
  },
  selectContainer: {
    marginBottom: 20,
  },
  selectInput: {
    width: '100%',
    padding: 12,
    borderWidth: 2,
    borderRadius: 8,
    fontSize: 14,
    backgroundColor: '#F3F2ED',
    color: '#2d3748',
  },
  selectOptions: {
    maxHeight: 200,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 6,
  },
  selectOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  selectOptionText: {
    fontSize: 14,
    color: '#2d3748',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
  },
  
  formContainer: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 2,
    width: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 25,
    elevation: 8,
  },
  formTitle: {
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '700',
  },
  input: {
    width: '100%',
    padding: 14,
    marginVertical: 6,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 6,
    fontSize: 15,
    backgroundColor: '#F3F2ED',
  },
  roleOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  roleOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#F3F2ED',
  },
  selectedRole: {
    backgroundColor: '#01311F',
    borderColor: '#01311F',
  },
  roleOptionText: {
    color: '#2d3748',
    fontWeight: '500',
  },
  selectedRoleText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  
  dashboardSection: {
    marginBottom: 24,
  },
  // NEW STYLES FOR DASHBOARD CARDS (2 SIDE BY SIDE)
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 16,
  },
  dashboardStatCard: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statCardIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statCardIcon: {
    fontSize: 24,
    color: '#ffffff',
  },
  statCardContent: {
    flex: 1,
  },
  statCardLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
    marginBottom: 4,
  },
  statCardNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  
  overviewStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 16,
  },
  overviewStatCard: {
    flex: 1,
    minWidth: 180,
    padding: 20,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overviewStatIcon: {
    fontSize: 32,
    color: '#ffffff',
  },
  overviewStatContent: {
    flex: 1,
  },
  overviewStatLabel: {
    fontSize: 12,
    color: '#ffffff',
    opacity: 0.9,
    fontWeight: '500',
    marginBottom: 4,
  },
  overviewStatNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },

  galleryModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  galleryModalContent: {
    width: '100%',
    maxWidth: 900,
    maxHeight: '90%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  galleryModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
  },
  galleryModalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  galleryModalSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  galleryCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryCloseButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  galleryScrollView: {
    maxHeight: '70%',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 16,
  },
  galleryImageCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 16,
  },
  galleryImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#f0f0f0',
  },
  galleryImageInfo: {
    padding: 12,
  },
  galleryImageCaption: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  galleryImageLocation: {
    fontSize: 12,
    marginBottom: 2,
  },
  galleryImageDate: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  galleryLoadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryLoadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  galleryEmptyContainer: {
    padding: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryEmptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  galleryEmptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  galleryEmptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  galleryModalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  galleryFooterButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 200,
    alignItems: 'center',
  },
  galleryFooterButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: '#666',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  noteContainer: {
    padding: 12,
    backgroundColor: '#e6f7ff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#91d5ff',
  },
  noteText: {
    fontStyle: 'italic',
    textAlign: 'center',
  },
});

export default AdminDashboard;
