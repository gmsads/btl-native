// app/owner-dashboard.tsx - WITH DARK BLUE THEME
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Linking,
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
} from 'react-native';
import AddService from './AddService';
import api, { 
  User, 
  Service, 
  OwnerStats, 
  CreateUserData, 
  UpdateUserData,
  ApiResponse 
} from './utils/api';

// Define the exact response structure based on your API
interface UsersApiResponse {
  success: boolean;
  message?: string;
  users?: User[];
  count?: number;
}

interface ServicesApiResponse {
  success: boolean;
  message?: string;
  services?: Service[];
  count?: number;
  total?: number;
  pagination?: any;
}

interface StatsApiResponse {
  success: boolean;
  message?: string;
  stats?: OwnerStats;
}

interface WorkersApiResponse {
  success: boolean;
  message?: string;
  workers?: User[];
  count?: number;
}

// Colors interface
interface Colors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  secondaryDark: string;
  darkBlue: string;
  darkBlueLight: string;
  darkBlueDark: string;
  darkBlueMuted: string;
  background: string;
  white: string;
  lightGrey: string;
  border: string;
  text: string;
  textLight: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

// Tab types
type TabType = 'dashboard' | 'users' | 'all-services' | 'active-services' | 'add-service';

// Image interface
interface ServiceImage {
  url: string;
  public_id: string;
  caption?: string;
  latitude?: number;
  longitude?: number;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  locationAddress?: string;
  takenAt?: string;
  createdAt?: string;
}

// Nav Item interface
interface NavItem {
  id: TabType;
  label: string;
  icon: string;
}

// Add User Form Props
interface AddUserFormProps {
  onUserAdded: () => void;
  colors: Colors;
}

// Edit User Form Props
interface EditUserFormProps {
  user: User;
  onUserUpdated: () => void;
  colors: Colors;
}

// Separate interfaces for Add and Edit User Forms
interface AddUserFormData {
  username: string;
  email: string;
  password: string;
  contactNumber: string;
  role: 'user' | 'client';
  businessName: string;
}

interface EditUserFormData {
  username: string;
  email: string;
  contactNumber: string;
  role: 'user' | 'client';
  businessName: string;
}

// Main Component
const OwnerDashboard: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ user?: string }>();
  
  // State for user data from params
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [allServices, setAllServices] = useState<Service[]>([]);
  const [activeServices, setActiveServices] = useState<Service[]>([]);
  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [availableWorkers, setAvailableWorkers] = useState<User[]>([]);
  const [assigningService, setAssigningService] = useState<Service | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [selectedWorker, setSelectedWorker] = useState<string>('');
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  
  // States for image viewing
  const [selectedServiceImages, setSelectedServiceImages] = useState<Service | null>(null);
  const [showImageModal, setShowImageModal] = useState<boolean>(false);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  // DARK BLUE THEME COLORS
  const colors: Colors = {
    primary: '#01311F',
    primaryLight: '#1a4731',
    primaryDark: '#001a0f',
    secondary: '#C6AA58',
    secondaryLight: '#d4b96a',
    secondaryDark: '#b8994a',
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
    info: '#3182ce'
  };

  const screenWidth = Dimensions.get('window').width;
  const isMobile = screenWidth < 768;

  // Load user data from params
  useEffect(() => {
    if (params.user) {
      try {
        const parsedUser = JSON.parse(params.user as string);
        setUser(parsedUser);
        console.log('✅ User loaded from params:', parsedUser.username, parsedUser.role);
      } catch (error) {
        console.error('❌ Error parsing user data:', error);
        // Redirect to login if no user
        if (Platform.OS === 'web') {
          window.location.replace('/login');
        } else {
          router.replace('/login');
        }
      }
    } else {
      console.log('⚠️ No user data in params, redirecting to login');
      if (Platform.OS === 'web') {
        window.location.replace('/login');
      } else {
        router.replace('/login');
      }
    }
  }, [params.user, router]);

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

  // Handle logout - COMPLETELY REWRITTEN FOR WEB
  const handleLogout = (): void => {
    if (Platform.OS === 'web') {
      // For web, use confirm instead of Alert.alert
      if (window.confirm('Are you sure you want to logout?')) {
        // Clear storage
        localStorage.clear();
        sessionStorage.clear();
        
        // Call logout API (fire and forget)
        api.auth.logout().catch(console.error);
        
        // Force immediate redirect
        window.location.href = '/login';
      }
    } else {
      // For native, use Alert.alert
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Logout',
            style: 'destructive',
            onPress: async () => {
              try {
                await api.auth.logout();
                router.replace('/login');
              } catch (error) {
                console.error('Logout error:', error);
                router.replace('/login');
              }
            }
          }
        ]
      );
    }
  };

  // Get location display for individual image
  const getImageLocation = (image: ServiceImage): string => {
    if (image.locationAddress) {
      return image.locationAddress;
    }
    if (image.location?.address) {
      return image.location.address;
    }
    
    // Handle lat/lng coordinates safely
    let lat: number | undefined;
    let lng: number | undefined;
    
    if (typeof image.latitude === 'number' && typeof image.longitude === 'number') {
      lat = image.latitude;
      lng = image.longitude;
    } else if (image.location?.lat && image.location?.lng) {
      lat = image.location.lat;
      lng = image.location.lng;
    }
    
    if (lat !== undefined && lng !== undefined) {
      return `GPS: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
    
    return 'Location data not available';
  };

  // Open Google Maps with coordinates
  const openInGoogleMaps = (image: ServiceImage): void => {
    let lat: number | undefined;
    let lng: number | undefined;
    
    if (typeof image.latitude === 'number' && typeof image.longitude === 'number') {
      lat = image.latitude;
      lng = image.longitude;
    } else if (image.location?.lat && image.location?.lng) {
      lat = image.location.lat;
      lng = image.location.lng;
    }
    
    if (lat !== undefined && lng !== undefined) {
      const url = `https://www.google.com/maps?q=${lat},${lng}`;
      Linking.openURL(url).catch(err => console.error('Error opening Google Maps:', err));
    }
  };

  // Function to handle viewing images for a service
  const handleViewImages = (service: Service): void => {
    setSelectedServiceImages(service);
    setCurrentImageIndex(0);
    setShowImageModal(true);
  };

  // Navigate to next image
  const nextImage = (): void => {
    if (selectedServiceImages && selectedServiceImages.images) {
      setCurrentImageIndex((prevIndex: number) => 
        prevIndex === selectedServiceImages.images!.length - 1 ? 0 : prevIndex + 1
      );
    }
  };

  // Navigate to previous image
  const prevImage = (): void => {
    if (selectedServiceImages && selectedServiceImages.images) {
      setCurrentImageIndex((prevIndex: number) => 
        prevIndex === 0 ? selectedServiceImages.images!.length - 1 : prevIndex - 1
      );
    }
  };

  // Close image modal
  const closeImageModal = (): void => {
    setShowImageModal(false);
    setSelectedServiceImages(null);
    setCurrentImageIndex(0);
  };

  // Safe date formatting function
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid Date';
    }
  };

  // Get image date with safe fallback
  const getImageDate = (image: ServiceImage): string => {
    const dateString = image.takenAt || image.createdAt;
    if (!dateString) return 'No date available';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Error formatting image date:', error);
      return 'Invalid Date';
    }
  };

  const fetchUsers = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await api.owner.getUsers();
      
      if (response && response.success) {
        setUsers(response.users || []);
      } else {
        setMessage(response?.message || 'Failed to fetch users');
      }
    } catch (error: any) {
      console.error('Error fetching users:', error);
      setMessage('Error fetching users: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAllServices = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await api.owner.getAllServices();
      
      if (response && response.success) {
        setAllServices(response.services || []);
      } else {
        setMessage(response?.message || 'Failed to fetch services');
      }
    } catch (error: any) {
      console.error('Error fetching services:', error);
      setMessage('Error fetching services: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveServices = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await api.owner.getAllServices('active');
      
      if (response && response.success) {
        const active = (response.services || []).filter((service: Service) => 
          service.status === 'active' || service.status === 'assigned' || service.status === 'in_progress'
        );
        setActiveServices(active);
      } else {
        setMessage(response?.message || 'Failed to fetch active services');
      }
    } catch (error: any) {
      console.error('Error fetching active services:', error);
      setMessage('Error fetching active services: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await api.owner.getStats();
      
      if (response?.success && response.stats) {
        const ownerStats = response.stats as OwnerStats;
        const safeStats: OwnerStats = {
          ...ownerStats,
          totalClients: ownerStats.totalClients || 0,
          totalUsers: ownerStats.totalUsers || 0,
          totalWorkers: ownerStats.totalWorkers || 0,
          totalServices: ownerStats.totalServices || 0,
          assignedServices: ownerStats.assignedServices || 0,
          unassignedServices: ownerStats.unassignedServices || 0,
          servicesByStatus: ownerStats.servicesByStatus || [],
          completionRate: ownerStats.completionRate || 0
        };
        setStats(safeStats);
      } else {
        setMessage(response?.message || 'Failed to fetch stats');
      }
    } catch (error: any) {
      console.error('Error fetching stats:', error);
      setMessage('Error fetching stats: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableWorkers = async (): Promise<void> => {
    try {
      const response = await api.owner.getAvailableWorkers();
      
      if (response && response.success) {
        setAvailableWorkers(response.workers || []);
      }
    } catch (error: any) {
      console.error('Error fetching workers:', error);
      setMessage('Error fetching workers: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    }
  };

  const deleteUser = async (userId: string): Promise<void> => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this user?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.owner.deleteUser(userId);
              if (response?.success) {
                setMessage('User deleted successfully');
                fetchUsers();
              } else {
                setMessage(response?.message || 'Failed to delete user');
              }
            } catch (error: any) {
              console.error('Error deleting user:', error);
              setMessage('Error deleting user: ' + (error.response?.data?.message || error.message || 'Unknown error'));
            }
          }
        }
      ]
    );
  };

  const deleteService = async (serviceId: string): Promise<void> => {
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
              const response = await api.owner.deleteService(serviceId);
              if (response?.success) {
                setMessage('Service deleted successfully');
                if (activeTab === 'all-services') {
                  fetchAllServices();
                } else if (activeTab === 'active-services') {
                  fetchActiveServices();
                }
              } else {
                setMessage(response?.message || 'Failed to delete service');
              }
            } catch (error: any) {
              console.error('Error deleting service:', error);
              setMessage('Error deleting service: ' + (error.response?.data?.message || error.message || 'Unknown error'));
            }
          }
        }
      ]
    );
  };

  const assignService = async (serviceId: string, workerId: string): Promise<void> => {
    try {
      const response = await api.owner.assignService(serviceId, workerId);
      
      if (response?.success) {
        setMessage('Service assigned successfully!');
        setIsModalVisible(false);
        setAssigningService(null);
        setSelectedWorker('');
        if (activeTab === 'all-services') {
          fetchAllServices();
        } else if (activeTab === 'active-services') {
          fetchActiveServices();
        }
      } else {
        setMessage(response?.message || 'Failed to assign service');
      }
    } catch (error: any) {
      console.error('Error assigning service:', error);
      setMessage('Error assigning service: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    }
  };

  const unassignService = async (serviceId: string): Promise<void> => {
    try {
      const response = await api.owner.unassignService(serviceId);
      
      if (response?.success) {
        setMessage('Service unassigned successfully!');
        if (activeTab === 'all-services') {
          fetchAllServices();
        } else if (activeTab === 'active-services') {
          fetchActiveServices();
        }
      } else {
        setMessage(response?.message || 'Failed to unassign service');
      }
    } catch (error: any) {
      console.error('Error unassigning service:', error);
      setMessage('Error unassigning service: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    }
  };

  const calculateDuration = (startDate?: string, endDate?: string): string => {
    if (!startDate || !endDate) return 'N/A';
    
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return 'N/A';
      }
      
      const timeDiff = end.getTime() - start.getTime();
      const days = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
      const dayText = days !== 1 ? 'days' : 'day';
      
      return days >= 0 ? `${days} ${dayText}` : 'N/A';
    } catch (error) {
      console.error('Error calculating duration:', error);
      return 'N/A';
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active':
      case 'assigned': 
      case 'in_progress': 
        return colors.success;
      case 'pending': 
        return colors.warning;
      case 'completed': 
        return colors.info;
      case 'cancelled': 
        return colors.danger;
      default: 
        return colors.textLight;
    }
  };

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'admin': return colors.danger;
      case 'owner': return colors.darkBlue;
      case 'user': return colors.secondary;
      case 'client': return colors.info;
      default: return colors.textLight;
    }
  };

  // Show loading if user is not loaded yet
  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.darkBlue} />
        <Text style={{ marginTop: 20, color: colors.darkBlue, fontSize: 16 }}>Loading dashboard...</Text>
      </View>
    );
  }

  const renderDashboard = () => (
    <ScrollView style={styles.scrollView}>
      <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>📊 Dashboard Overview</Text>
      
      {stats && (
        <>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: colors.darkBlue }]}>
              <Text style={styles.statIcon}>👥</Text>
              <Text style={styles.statLabel}>TOTAL USERS</Text>
              <Text style={styles.statNumber}>{stats.totalUsers}</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.darkBlue }]}>
              <Text style={styles.statIcon}>👷</Text>
              <Text style={styles.statLabel}>WORKERS</Text>
              <Text style={styles.statNumber}>{stats.totalWorkers}</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.darkBlue }]}>
              <Text style={styles.statIcon}>🏢</Text>
              <Text style={styles.statLabel}>CLIENTS</Text>
              <Text style={styles.statNumber}>{stats.totalClients}</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.darkBlue }]}>
              <Text style={styles.statIcon}>📋</Text>
              <Text style={styles.statLabel}>SERVICES</Text>
              <Text style={styles.statNumber}>{stats.totalServices}</Text>
            </View>
          </View>

          <View style={styles.statsContainer}>
            <View style={[styles.statsBox, { borderTopColor: colors.darkBlue, borderTopWidth: 4 }]}>
              <Text style={[styles.statsBoxTitle, { color: colors.darkBlue }]}>📈 Services by Status</Text>
              {stats.servicesByStatus && stats.servicesByStatus.map((item, index) => (
                <View key={`status-${item._id}-${index}`} style={styles.statusItem}>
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
        
        {activeServices.slice(0, 3).map((service, index) => (
          <View key={`dashboard-service-${service._id}-${index}`} style={[styles.serviceCard, { borderLeftColor: colors.success }]}>
            <View style={styles.serviceHeader}>
              <View style={styles.serviceInfo}>
                <Text style={styles.serviceName}>{service.businessName}</Text>
                <Text style={styles.serviceType}>
                  {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                </Text>
                <Text style={styles.serviceUser}>
                  {service.createdBy.username}
                  {service.assignedTo && (
                    <Text style={{ color: colors.success, fontWeight: '600' }}>
                      {' → '}{service.assignedTo.username}
                    </Text>
                  )}
                </Text>
              </View>
              <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(service.status) }]}>
                {service.status.toUpperCase()}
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

  const renderUsers = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>👥 User Management</Text>
        <AddUserForm onUserAdded={fetchUsers} colors={colors} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.darkBlue} />
          <Text style={styles.loadingText}>Loading users...</Text>
        </View>
      ) : (
        <View style={styles.tableContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={true}
            contentContainerStyle={styles.tableContentContainer}
          >
            <View style={styles.tableWrapper}>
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
                <View style={[styles.tableHeaderCell, { width: 120 }]}>
                  <Text style={styles.tableHeaderText}>Created</Text>
                </View>
                <View style={[styles.tableHeaderCell, { width: 180 }]}>
                  <Text style={styles.tableHeaderText}>Actions</Text>
                </View>
              </View>
              {users.map((userItem, index) => (
                <View key={`user-${userItem._id}-${index}`} style={styles.tableRow}>
                  <View style={[styles.tableCell, { width: 150 }]}>
                    <Text style={styles.userNameText}>{userItem.username}</Text>
                    {isMobile && (
                      <>
                        <Text style={styles.userEmail}>{userItem.email}</Text>
                        {userItem.contactNumber && (
                          <Text style={styles.userContact}>📞 {userItem.contactNumber}</Text>
                        )}
                      </>
                    )}
                  </View>
                  {!isMobile && (
                    <View style={[styles.tableCell, { width: 200 }]}>
                      <Text style={styles.tableCellText}>{userItem.email}</Text>
                    </View>
                  )}
                  <View style={[styles.tableCell, { width: 100 }]}>
                    <Text style={[styles.roleBadge, { backgroundColor: getRoleColor(userItem.role) }]}>
                      {userItem.role.toUpperCase()}
                    </Text>
                  </View>
                  {!isMobile && (
                    <View style={[styles.tableCell, { width: 120 }]}>
                      <Text style={styles.tableCellText}>
                        {userItem.contactNumber ? (
                          <Text style={{ color: colors.darkBlue, fontWeight: '600' }}>
                            📞 {userItem.contactNumber}
                          </Text>
                        ) : '-'}
                      </Text>
                    </View>
                  )}
                  {!isMobile && (
                    <View style={[styles.tableCell, { width: 150 }]}>
                      <Text style={styles.tableCellText}>{userItem.businessName || '-'}</Text>
                    </View>
                  )}
                  {!isMobile && (
                    <View style={[styles.tableCell, { width: 120 }]}>
                      <Text style={styles.tableCellText}>
                        {formatDate(userItem.createdAt)}
                      </Text>
                    </View>
                  )}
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
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );

  const renderAllServices = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>📋 All Services</Text>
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
        <View style={styles.tableContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={true}>
            <View>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Business</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Service Type</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Qty</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Duration</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Start Date</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>End Date</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Status</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Assigned To</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Images</Text>
                <Text style={[styles.tableHeaderCell, { color: colors.white }]}>Actions</Text>
              </View>
              {allServices.map((service, index) => (
                <View key={`all-service-${service._id}-${index}`} style={styles.tableRow}>
                  <Text style={[styles.tableCell, styles.businessName]}>{service.businessName}</Text>
                  <Text style={styles.tableCell}>
                    {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                  </Text>
                  <View style={styles.tableCell}>
                    <Text style={[styles.quantityBadge, { backgroundColor: colors.darkBlue, color: colors.white }]}>{service.quantity || '0'}</Text>
                  </View>
                  <Text style={styles.tableCell}>
                    {calculateDuration(service.startDate, service.endDate)}
                  </Text>
                  <Text style={styles.tableCell}>
                    {formatDate(service.startDate)}
                  </Text>
                  <Text style={styles.tableCell}>
                    {formatDate(service.endDate)}
                  </Text>
                  <View style={styles.tableCell}>
                    <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(service.status) }]}>
                      {service.status.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.tableCell}>
                    {service.assignedTo ? (
                      <>
                        <Text style={styles.assignedName}>
                          {isMobile ? service.assignedTo.username.split(' ')[0] : service.assignedTo.username}
                        </Text>
                        {!isMobile && (
                          <>
                            <Text style={styles.assignedEmail}>{service.assignedTo.email}</Text>
                            {service.assignedTo.contactNumber && (
                              <Text style={styles.assignedContact}>📞 {service.assignedTo.contactNumber}</Text>
                            )}
                          </>
                        )}
                        <TouchableOpacity
                          onPress={() => unassignService(service._id)}
                          style={[styles.button, styles.warningButton]}
                        >
                          <Text style={styles.buttonText}>Unassign</Text>
                        </TouchableOpacity>
                      </>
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
                  <View style={styles.tableCell}>
                    {service.images && service.images.length > 0 ? (
                      <TouchableOpacity
                        onPress={() => handleViewImages(service)}
                        style={[styles.button, { backgroundColor: colors.darkBlue, borderRadius: 20 }]}
                      >
                        <Text style={styles.buttonText}>📷 {service.images?.length || 0}</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={[styles.imageCount, { backgroundColor: colors.textLight, color: colors.white }]}>
                        {service.images?.length || 0}
                      </Text>
                    )}
                  </View>
                  <View style={styles.tableCell}>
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
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );

  const renderActiveServices = () => (
    <ScrollView style={styles.scrollView}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>🟢 Active Services</Text>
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
        activeServices.map((service, index) => (
          <View key={`active-service-${service._id}-${index}`} style={[styles.serviceDetailCard, { borderLeftColor: getStatusColor(service.status) }]}>
            <View style={styles.serviceDetailHeader}>
              <View style={styles.serviceDetailInfo}>
                <Text style={styles.serviceDetailName}>{service.businessName}</Text>
                <Text style={styles.serviceDetailType}>
                  <Text style={styles.boldText}>Service:</Text>{' '}
                  {service.serviceType === 'other' ? service.customServiceType : service.serviceType}
                </Text>
                <Text style={styles.serviceDetailCreator}>
                  <Text style={styles.boldText}>Created by:</Text> {service.createdBy.username}
                  {!isMobile && ` (${service.createdBy.email})`}
                  {!isMobile && service.createdBy.contactNumber && ` 📞 ${service.createdBy.contactNumber}`}
                </Text>
                {service.assignedTo && (
                  <Text style={[styles.serviceDetailCreator, { color: colors.success }]}>
                    <Text style={styles.boldText}>Assigned to:</Text> {service.assignedTo.username}
                    {!isMobile && ` (${service.assignedTo.email})`}
                    {!isMobile && service.assignedTo.contactNumber && ` 📞 ${service.assignedTo.contactNumber}`}
                  </Text>
                )}
              </View>
              <View style={styles.serviceDetailBadges}>
                <Text style={[styles.statusBadge, { backgroundColor: getStatusColor(service.status) }]}>
                  {service.status.toUpperCase()}
                </Text>
                {service.images && service.images.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => handleViewImages(service)}
                    style={[styles.button, { backgroundColor: colors.darkBlue }]}
                  >
                    <Text style={styles.buttonText}>📷 {service.images?.length || 0}</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.imageCountBadge, { backgroundColor: colors.textLight, color: colors.white }]}>
                    {service.images?.length || 0} images
                  </Text>
                )}
                {!service.assignedTo && (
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
                  {formatDate(service.startDate)}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>End Date:</Text>
                <Text style={styles.detailValue}>
                  {formatDate(service.endDate)}
                </Text>
              </View>
            </View>

            <Text style={styles.serviceDescription}>{service.description}</Text>

            <View style={styles.serviceFooter}>
              <Text style={styles.footerText}>
                <Text style={styles.boldText}>Location:</Text> {service.location?.address || 'Auto location'}
              </Text>
              <Text style={styles.footerText}>
                <Text style={styles.boldText}>Created:</Text> {formatDate(service.createdAt)}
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
    <View style={styles.scrollView}>
      <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>➕ Add New Service</Text>
      <AddService
        onSuccess={() => {
          setActiveTab('all-services');
          setMessage('Service created successfully!');
        }}
      />
    </View>
  );

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'all-services', label: 'All Services', icon: '📋' },
    { id: 'active-services', label: 'Active Services', icon: '🟢' },
    { id: 'add-service', label: 'Add Service', icon: '➕' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'users': return renderUsers();
      case 'all-services': return renderAllServices();
      case 'active-services': return renderActiveServices();
      case 'add-service': return renderAddService();
      default: return renderDashboard();
    }
  };

  // Image Modal Component
  const ImageModal = () => {
    if (!selectedServiceImages || !selectedServiceImages.images) return null;

    return (
      <Modal
        animationType="fade"
        transparent={true}
        visible={showImageModal}
        onRequestClose={closeImageModal}
      >
        <View style={styles.imageModalOverlay}>
          <View style={styles.imageModalContent}>
            <TouchableOpacity 
              onPress={closeImageModal}
              style={[styles.closeButton, { backgroundColor: colors.darkBlue }]}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>

            {selectedServiceImages.images.length > 1 && (
              <TouchableOpacity 
                onPress={prevImage}
                style={[styles.navButton, styles.prevButton, { backgroundColor: colors.darkBlue }]}
              >
                <Text style={styles.navButtonText}>‹</Text>
              </TouchableOpacity>
            )}

            <View style={styles.imageContainer}>
              <Image 
                source={{ uri: selectedServiceImages.images[currentImageIndex].url }} 
                style={styles.modalImage}
                resizeMode="contain"
                onError={() => console.log('Image failed to load')}
              />
              
              <TouchableOpacity
                onPress={() => openInGoogleMaps(selectedServiceImages.images![currentImageIndex])}
                style={[styles.locationBubble, { backgroundColor: `${colors.darkBlue}CC` }]}
              >
                <Text style={styles.locationBubbleText}>
                  📍 {getImageLocation(selectedServiceImages.images![currentImageIndex])}
                </Text>
              </TouchableOpacity>
            </View>

            {selectedServiceImages.images.length > 1 && (
              <TouchableOpacity 
                onPress={nextImage}
                style={[styles.navButton, styles.nextButton, { backgroundColor: colors.darkBlue }]}
              >
                <Text style={styles.navButtonText}>›</Text>
              </TouchableOpacity>
            )}

            <View style={styles.imageInfo}>
              <Text style={styles.imageCounter}>
                Image {currentImageIndex + 1} of {selectedServiceImages.images.length}
              </Text>
              
              <Text style={styles.imageDetail}>
                <Text style={styles.boldText}>Service:</Text> {selectedServiceImages.businessName}
              </Text>
              
              <Text style={styles.imageDetail}>
                <Text style={styles.boldText}>Caption:</Text>{' '}
                {selectedServiceImages.images[currentImageIndex].caption || 'No caption'}
              </Text>
              
              <Text style={styles.imageDetail}>
                <Text style={styles.boldText}>Date:</Text>{' '}
                {getImageDate(selectedServiceImages.images[currentImageIndex])}
              </Text>

              <View style={styles.modalProgress}>
                <Text style={styles.modalProgressText}>
                  <Text style={styles.boldText}>Progress:</Text>{' '}
                  {selectedServiceImages.images.length}/{selectedServiceImages.quantity || 0} images
                </Text>
                <View style={styles.modalProgressBar}>
                  <View style={[
                    styles.modalProgressFill,
                    { 
                      width: `${(selectedServiceImages.images.length / 
                      (Number(selectedServiceImages.quantity || 0) || 1)) * 100}%`,
                      backgroundColor: colors.success
                    }
                  ]} />
                </View>
              </View>
            </View>

            {isMobile && selectedServiceImages.images.length > 1 && (
              <Text style={styles.mobileInstructions}>
                Swipe left/right to navigate • Tap location to open in Google Maps
              </Text>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={colors.darkBlue} barStyle="light-content" />
      
      <Modal
        animationType="slide"
        transparent={true}
        visible={sidebarOpen && isMobile}
        onRequestClose={() => setSidebarOpen(false)}
      >
        <View style={styles.sidebarModal}>
          <View style={[styles.sidebar, { backgroundColor: colors.darkBlue }]}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>Dashboard</Text>
              <Text style={styles.sidebarSubtitle}>{user.username}</Text>
            </View>
            <ScrollView style={styles.sidebarNav}>
              {navItems.map((item, index) => (
                <TouchableOpacity
                  key={`nav-${item.id}-${index}`}
                  style={[
                    styles.navItem,
                    activeTab === item.id && { backgroundColor: colors.white }
                  ]}
                  onPress={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                >
                  <Text style={[
                    styles.navIcon,
                    activeTab === item.id && { color: colors.darkBlue }
                  ]}>
                    {item.icon}
                  </Text>
                  <Text style={[
                    styles.navText,
                    activeTab === item.id && { color: colors.darkBlue, fontWeight: '700' }
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          <TouchableOpacity
            style={styles.sidebarOverlay}
            onPress={() => setSidebarOpen(false)}
          />
        </View>
      </Modal>

      {!isMobile && (
        <View style={[styles.sidebar, { backgroundColor: colors.darkBlue }]}>
          <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarTitle}>Dashboard</Text>
            <Text style={styles.sidebarSubtitle}>{user.username}</Text>
          </View>
          <ScrollView style={styles.sidebarNav}>
            {navItems.map((item, index) => (
              <TouchableOpacity
                key={`nav-${item.id}-${index}`}
                style={[
                  styles.navItem,
                  activeTab === item.id && { backgroundColor: colors.white }
                ]}
                onPress={() => setActiveTab(item.id)}
              >
                <Text style={[
                  styles.navIcon,
                  activeTab === item.id && { color: colors.darkBlue }
                ]}>
                  {item.icon}
                </Text>
                <Text style={[
                  styles.navText,
                  activeTab === item.id && { color: colors.darkBlue, fontWeight: '700' }
                ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.mainContent}>
        {isMobile && (
          <View style={styles.mobileHeader}>
            <TouchableOpacity
              onPress={() => setSidebarOpen(true)}
              style={[styles.button, { backgroundColor: colors.darkBlue }]}
            >
              <Text style={styles.buttonText}>☰ Menu</Text>
            </TouchableOpacity>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: colors.darkBlue }]}>{user.username}</Text>
              <Text style={styles.userRole}>Dashboard</Text>
            </View>
            <TouchableOpacity
              onPress={handleLogout}
              style={[styles.button, { backgroundColor: colors.danger }]}
            >
              <Text style={styles.buttonText}>🚪 Logout</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isMobile && (
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSubtitle}>Welcome back, {user.username}</Text>
            </View>
            <View style={styles.headerRight}>
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.darkBlue }]}>{user.username}</Text>
                <Text style={styles.userRole}>Dashboard</Text>
              </View>
              <TouchableOpacity
                onPress={handleLogout}
                style={[styles.button, { backgroundColor: colors.danger }]}
              >
                <Text style={styles.buttonText}>🚪 Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {message ? (
          <View style={[
            styles.message,
            message.includes('success') ? styles.successMessage : styles.errorMessage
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

      <ImageModal />

      <Modal
        animationType="fade"
        transparent={true}
        visible={isModalVisible && assigningService !== null}
        onRequestClose={() => {
          setIsModalVisible(false);
          setAssigningService(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { borderColor: colors.darkBlue, borderWidth: 2 }]}>
            <Text style={[styles.modalTitle, { color: colors.darkBlue }]}>Assign Service</Text>
            <Text style={styles.modalText}>
              Assign <Text style={styles.boldText}>{assigningService?.businessName}</Text> to a worker:
            </Text>
            
            <View style={styles.selectContainer}>
              <TextInput
                style={[styles.selectInput, { borderColor: colors.darkBlue }]}
                placeholder="Select a worker"
                value={selectedWorker}
                onChangeText={setSelectedWorker}
                editable={false}
              />
              <ScrollView style={styles.selectOptions}>
                {availableWorkers.map((worker, index) => (
                  <TouchableOpacity
                    key={`worker-${worker._id}-${index}`}
                    style={styles.selectOption}
                    onPress={() => setSelectedWorker(worker._id)}
                  >
                    <Text style={styles.selectOptionText}>
                      {worker.username} ({worker.email}) {worker.contactNumber ? `📞 ${worker.contactNumber}` : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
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
                  }
                }}
                disabled={!selectedWorker}
                style={[
                  styles.button,
                  { backgroundColor: selectedWorker ? colors.darkBlue : colors.textLight }
                ]}
              >
                <Text style={styles.buttonText}>
                  Assign Service
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Add User Form Component
const AddUserForm: React.FC<AddUserFormProps> = ({ onUserAdded, colors }) => {
  const [showForm, setShowForm] = useState<boolean>(false);
  const [formData, setFormData] = useState<AddUserFormData>({
    username: '',
    email: '',
    password: '',
    contactNumber: '',
    role: 'user',
    businessName: ''
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');

  const handleSubmit = async (): Promise<void> => {
    setLoading(true);
    setMessage('');

    try {
      const response = await api.owner.createUser(formData);
      if (response?.success) {
        setMessage('User created successfully!');
        setFormData({
          username: '',
          email: '',
          password: '',
          contactNumber: '',
          role: 'user',
          businessName: ''
        });
        setShowForm(false);
        onUserAdded();
      } else {
        setMessage(response?.message || 'Failed to create user');
      }
    } catch (error: any) {
      console.error('Error creating user:', error);
      setMessage('Error creating user: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (!showForm) {
    return (
      <TouchableOpacity
        onPress={() => setShowForm(true)}
        style={[styles.button, { backgroundColor: colors.darkBlue }]}
      >
        <Text style={[styles.buttonText, { color: colors.white }]}>👤 Add User</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.formContainer, { borderColor: colors.darkBlue }]}>
      <Text style={[styles.formTitle, { color: colors.darkBlue }]}>Add New User</Text>
      {message ? (
        <View style={[
          styles.message,
          message.includes('success') ? styles.successMessage : styles.errorMessage
        ]}>
          <Text style={styles.messageText}>{message}</Text>
        </View>
      ) : null}
      
      <TextInput
        style={styles.input}
        placeholder="Username"
        value={formData.username}
        onChangeText={(text: string) => setFormData({ ...formData, username: text })}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={formData.email}
        onChangeText={(text: string) => setFormData({ ...formData, email: text })}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={formData.password}
        onChangeText={(text: string) => setFormData({ ...formData, password: text })}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Contact Number (e.g., +1234567890)"
        value={formData.contactNumber}
        onChangeText={(text: string) => setFormData({ ...formData, contactNumber: text })}
        keyboardType="phone-pad"
      />
      
      <View style={styles.selectContainer}>
        <TextInput
          style={[styles.selectInput, { borderColor: colors.darkBlue }]}
          placeholder="Select Role"
          value={formData.role === 'user' ? 'Worker' : formData.role}
          editable={false}
        />
        <View style={styles.roleOptions}>
          <TouchableOpacity
            style={[styles.roleOption, formData.role === 'user' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue }]}
            onPress={() => setFormData({ ...formData, role: 'user' })}
          >
            <Text style={formData.role === 'user' ? styles.selectedRoleText : styles.roleOptionText}>
              Worker
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleOption, formData.role === 'client' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue }]}
            onPress={() => setFormData({ ...formData, role: 'client' })}
          >
            <Text style={formData.role === 'client' ? styles.selectedRoleText : styles.roleOptionText}>
              Client
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {formData.role === 'client' && (
        <TextInput
          style={styles.input}
          placeholder="Business Name"
          value={formData.businessName}
          onChangeText={(text: string) => setFormData({ ...formData, businessName: text })}
        />
      )}
      
      <View style={styles.formButtons}>
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          style={[
            styles.button,
            { backgroundColor: loading ? colors.textLight : colors.darkBlue, flex: 1 }
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.white }]}>
            {loading ? 'Creating...' : 'Create User'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowForm(false)}
          style={[styles.button, { backgroundColor: colors.textLight, flex: 1 }]}
        >
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// Edit User Form Component
const EditUserForm: React.FC<EditUserFormProps> = ({ user, onUserUpdated, colors }) => {
  const [showForm, setShowForm] = useState<boolean>(false);
  const [formData, setFormData] = useState<EditUserFormData>({
    username: user.username,
    email: user.email || '',
    contactNumber: user.contactNumber || '',
    role: user.role as 'user' | 'client',
    businessName: user.businessName || ''
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');

  const handleSubmit = async (): Promise<void> => {
    setLoading(true);
    setMessage('');

    try {
      const response = await api.owner.updateUser(user._id, formData);
      if (response?.success) {
        setMessage('User updated successfully!');
        setShowForm(false);
        onUserUpdated();
      } else {
        setMessage(response?.message || 'Failed to update user');
      }
    } catch (error: any) {
      console.error('Error updating user:', error);
      setMessage('Error updating user: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (!showForm) {
    return (
      <TouchableOpacity
        onPress={() => setShowForm(true)}
        style={[styles.button, { backgroundColor: colors.darkBlue }]}
      >
        <Text style={styles.buttonText}>✏️ Edit</Text>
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
        <View style={[styles.modalContent, { borderColor: colors.darkBlue, borderWidth: 2 }]}>
          <Text style={[styles.modalTitle, { color: colors.darkBlue }]}>Edit User</Text>
          {message ? (
            <View style={[
              styles.message,
              message.includes('success') ? styles.successMessage : styles.errorMessage
            ]}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          ) : null}
          
          <TextInput
            style={styles.input}
            placeholder="Username"
            value={formData.username}
            onChangeText={(text: string) => setFormData({ ...formData, username: text })}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={formData.email}
            onChangeText={(text: string) => setFormData({ ...formData, email: text })}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Contact Number (e.g., +1234567890)"
            value={formData.contactNumber}
            onChangeText={(text: string) => setFormData({ ...formData, contactNumber: text })}
            keyboardType="phone-pad"
          />
          
          <View style={styles.selectContainer}>
            <TextInput
              style={[styles.selectInput, { borderColor: colors.darkBlue }]}
              placeholder="Select Role"
              value={formData.role === 'user' ? 'Worker' : formData.role}
              editable={false}
            />
            <View style={styles.roleOptions}>
              <TouchableOpacity
                style={[styles.roleOption, formData.role === 'user' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue }]}
                onPress={() => setFormData({ ...formData, role: 'user' })}
              >
                <Text style={formData.role === 'user' ? styles.selectedRoleText : styles.roleOptionText}>
                  Worker
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleOption, formData.role === 'client' && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue }]}
                onPress={() => setFormData({ ...formData, role: 'client' })}
              >
                <Text style={formData.role === 'client' ? styles.selectedRoleText : styles.roleOptionText}>
                  Client
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          {formData.role === 'client' && (
            <TextInput
              style={styles.input}
              placeholder="Business Name"
              value={formData.businessName}
              onChangeText={(text: string) => setFormData({ ...formData, businessName: text })}
            />
          )}
          <View style={styles.modalButtons}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              style={[
                styles.button,
                { backgroundColor: loading ? colors.textLight : colors.darkBlue, flex: 1 }
              ]}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Updating...' : 'Update User'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowForm(false)}
              style={[styles.button, { backgroundColor: colors.textLight, flex: 1 }]}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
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
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    gap: 20,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: 180,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 5,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 6,
    color: '#ffffff',
  },
  statLabel: {
    fontSize: 13,
    opacity: 0.9,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 6,
  },
  statNumber: {
    fontSize: 28,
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
    padding: 18,
    borderRadius: 10,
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
    fontSize: 15,
    color: '#01311F',
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 10,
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
  tableContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#ffffff',
    minWidth: '100%',
  },
  tableContentContainer: {
    minWidth: '100%',
  },
  tableWrapper: {
    minWidth: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1E3A8A',
    minWidth: '100%',
  },
  tableHeaderCell: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'flex-start',
    borderRightWidth: 1,
    borderRightColor: '#3B82F6',
    fontWeight: '600',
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
  userNameText: {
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
  imageButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    minWidth: 80,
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
  assignedContact: {
    fontSize: 12,
    color: '#01311F',
    fontWeight: '600',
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
  footerText: {
    fontWeight: '600',
    color: '#01311F',
    fontSize: 13,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  sidebarModal: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 260,
    height: '100%',
  },
  sidebarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(1, 49, 31, 0.6)',
  },
  sidebarHeader: {
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#C6AA58',
    marginBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sidebarTitle: {
    marginBottom: 6,
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  sidebarSubtitle: {
    color: '#d4b96a',
    fontSize: 14,
  },
  sidebarNav: {
    flex: 1,
    paddingHorizontal: 20,
  },
  navItem: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginBottom: 6,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navIcon: {
    fontSize: 16,
    color: '#ffffff',
  },
  navText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
  },
  mainContent: {
    flex: 1,
    padding: 24,
  },
  mobileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  userInfo: {
    alignItems: 'flex-end',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
  },
  userRole: {
    fontSize: 12,
    color: '#718096',
  },
  header: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#C6AA58',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  headerTitle: {
    color: '#01311F',
    marginBottom: 6,
    fontSize: 24,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#718096',
    fontSize: 14,
  },
  message: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
    marginBottom: 20,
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
    fontSize: 14,
    fontWeight: '600',
  },
  closeMessage: {
    fontSize: 18,
    fontWeight: 'bold',
    width: 24,
    height: 24,
    textAlign: 'center',
    lineHeight: 24,
  },
  content: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    minHeight: 400,
    borderWidth: 1,
    borderColor: '#e9ecef',
    flex: 1,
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
    borderWidth: 2,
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
    maxHeight: 150,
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
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imageModalContent: {
    position: 'relative',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1101,
  },
  closeButtonText: {
    color: 'white',
    fontSize: 18,
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    borderRadius: 25,
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1101,
  },
  prevButton: {
    left: 20,
  },
  nextButton: {
    right: 20,
  },
  navButtonText: {
    color: 'white',
    fontSize: 20,
  },
  imageContainer: {
    width: '100%',
    height: '70%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
    marginBottom: 15,
  },
  locationBubble: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C6AA58',
    marginTop: 12,
  },
  locationBubbleText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  imageInfo: {
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    maxWidth: 600,
    marginTop: 15,
  },
  imageCounter: {
    color: 'white',
    fontSize: 16,
    marginBottom: 8,
    fontWeight: 'bold',
  },
  imageDetail: {
    marginBottom: 6,
    fontSize: 14,
    color: 'white',
  },
  modalProgress: {
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
  },
  modalProgressText: {
    fontSize: 13,
    marginBottom: 4,
    fontWeight: '600',
    color: 'white',
  },
  modalProgressBar: {
    width: '100%',
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  modalProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  mobileInstructions: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default OwnerDashboard;