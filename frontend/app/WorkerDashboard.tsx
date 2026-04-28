// app/WorkerDashboard.tsx - WITH DARK BLUE THEME
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from 'react-native';

// Import API and Service type
import api, { Service } from './utils/api';

// Define other interfaces locally to avoid conflicts
interface User {
  _id: string;
  username: string;
  email?: string;
  contactNumber: string;
  role: 'user' | 'worker' | 'owner' | 'admin' | 'client';
  businessName?: string;
  ownerLevel?: string;
  isActive?: boolean;
}

interface ServiceLocation {
  address: string;
  latitude?: number;
  longitude?: number;
}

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

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  token?: string;
  user?: User;
  users?: User[];
  services?: Service[];
}

const WorkerDashboard: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ user?: string }>();
  
  const [user, setUser] = useState<User | null>(null);
  const [assignedServices, setAssignedServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  // DARK BLUE THEME Color scheme for consistent UI
  const colors = {
    primary: '#01311F',
    secondary: '#C6AA58',
    darkBlue: '#1E3A8A',      // Main Dark Blue
    darkBlueLight: '#2563EB',  // Lighter variant
    darkBlueDark: '#172554',   // Darker variant
    darkBlueMuted: '#3B82F6',  // Muted blue
    background: '#F3F2ED',
    white: '#ffffff',
    success: '#38a169',
    warning: '#d69e2e',
    danger: '#e53e3e',
    info: '#3182ce',
    gray: '#718096',
    darkGray: '#2d3748',
  };

  // Parse user data from params on component mount
  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        if (params.user) {
          const parsedUser = JSON.parse(params.user as string) as User;
          setUser(parsedUser);
          console.log('👷 Worker logged in:', parsedUser.username);
          console.log('👷 Worker ID:', parsedUser._id);
          
          // Get current user data from API for verification
          await getUserData();
          await fetchAssignedServices();
        } else {
          // If no user data, redirect to login
          console.log('No user data found, redirecting to login');
          router.replace('/login');
        }
      } catch (error) {
        console.error('Error initializing dashboard:', error);
        setError('Failed to load dashboard. Please login again.');
        router.replace('/login');
      }
    };

    initializeDashboard();
  }, [params.user]);

  // Get current user data from API
  const getUserData = async (): Promise<User | null> => {
    try {
      const response = await api.auth.getMe();
      console.log('👷 GetMe response:', response.success, response.user?._id);
      if (response.success && response.user) {
        setUser(response.user as User);
        return response.user as User;
      }
    } catch (error) {
      console.error('Error getting user data:', error);
    }
    return null;
  };

  // Fetch assigned services for the worker
  const fetchAssignedServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get current user ID
      const currentUser = user || await getUserData();
      if (!currentUser) {
        setError('User not found. Please login again.');
        setLoading(false);
        return;
      }
      
      console.log('👷 Fetching services for user:', currentUser._id);
      
      // Use the correct API endpoint for assigned services
      const response = await api.services.getAssignedToMe();
      
      console.log('👷 Assigned-to-me response:', {
        success: response.success,
        servicesCount: response.services?.length || 0,
        message: response.message
      });
      
      if (response.success && response.services) {
        setAssignedServices(response.services);
      } else {
        // Fallback to getAllServices if specific endpoint fails
        console.log('👷 Falling back to getAllServices...');
        const allResponse = await api.services.getAllServices();
        
        if (allResponse.success) {
          // Handle different response structures
          let services: Service[] = [];
          
          // Check all possible places where services might be
          if (allResponse.services) {
            services = allResponse.services;
          } else if (allResponse.data && allResponse.data.services) {
            services = allResponse.data.services;
          } else if (Array.isArray(allResponse.data)) {
            services = allResponse.data;
          }
          
          console.log('👷 Total services found:', services.length);
          
          // Filter services assigned to this worker
          const assigned = services.filter((service: Service) => {
            if (!service.assignedTo) return false;
            
            // Handle both string ID and populated user object
            const assignedUser = service.assignedTo;
            if (typeof assignedUser === 'string') {
              return assignedUser === currentUser._id;
            } else if (assignedUser && typeof assignedUser === 'object' && '_id' in assignedUser) {
              return assignedUser._id === currentUser._id;
            }
            return false;
          });
          
          console.log('👷 Filtered assigned services:', assigned.length);
          setAssignedServices(assigned);
        } else {
          setError(response.message || allResponse.message || 'Failed to fetch services. Please try again.');
        }
      }
    } catch (error: any) {
      console.error('Error fetching services:', error);
      setError(error.message || 'Network error. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?._id]);

  // Handle pull-to-refresh
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchAssignedServices();
  }, [fetchAssignedServices]);

  // Handle logout - Web compatible version
  const handleLogout = async () => {
    if (Platform.OS === 'web') {
      // Web: Use confirm dialog or custom modal
      setShowLogoutModal(true);
    } else {
      // Mobile: Use Alert API
      Alert.alert(
        'Logout',
        'Are you sure you want to logout?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Logout',
            style: 'destructive',
            onPress: performLogout
          }
        ]
      );
    }
  };

  // Perform the actual logout action
  const performLogout = async () => {
    try {
      // Show loading state
      setLoading(true);
      
      // Clear any stored token or user data
      await api.auth.logout();
      
      // Clear local storage for web
      if (Platform.OS === 'web') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      
      // Navigate to login
      router.replace('/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Even if API logout fails, still redirect to login
      
      // Clear local storage for web
      if (Platform.OS === 'web') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      
      router.replace('/login');
    } finally {
      setLoading(false);
      setShowLogoutModal(false);
    }
  };

  // Cancel logout
  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  // Get color based on service status
  const getStatusColor = (status: string): string => {
    switch (status?.toLowerCase() || '') {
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
        return colors.gray;
    }
  };

  // Format status for display
  const getStatusText = (status: string): string => {
    if (!status) return 'UNKNOWN';
    switch (status.toLowerCase()) {
      case 'in_progress': return 'IN PROGRESS';
      default: return status.toUpperCase();
    }
  };

  // Format date for display
  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'Not set';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid date';
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // Handle service item press - FIXED NAVIGATION
  const handleServicePress = (service: Service) => {
    // Validate service has required fields
    if (!service || !service._id) {
      Alert.alert('Error', 'Invalid service data');
      return;
    }

    console.log('📱 Navigating to service:', service._id);
    
    try {
      // FIXED: Use correct path and properly stringify the service
      router.push({
        pathname: './ServiceDetails',
        params: { 
          service: JSON.stringify(service)
        }
      });
    } catch (error) {
      console.error('Navigation error:', error);
      Alert.alert('Error', 'Failed to open service details');
    }
  };

  // Navigate to image upload - FIXED VERSION
  const handleUploadImages = () => {
    if (!user) {
      Alert.alert('Error', 'User not found. Please login again.');
      return;
    }

    if (assignedServices.length === 0) {
      Alert.alert(
        'No Services',
        'You don\'t have any assigned services to upload images for.',
        [{ text: 'OK' }]
      );
      return;
    }

    if (assignedServices.length === 1) {
      // If only one service, go directly to upload for that service
      try {
        console.log('📸 Navigating to image upload for service:', assignedServices[0]._id);
        console.log('Service data:', assignedServices[0]);
        
        // FIXED: Use correct path and properly stringify the service
        router.push({
          pathname: './ImageUpload',
          params: { 
            service: JSON.stringify(assignedServices[0])
          }
        });
      } catch (error) {
        console.error('Navigation error:', error);
        Alert.alert('Error', 'Failed to open image upload');
      }
    } else {
      // If multiple services, show selection alert
      const serviceOptions = assignedServices.map(service => ({
        text: service.businessName || `Service ${service._id.slice(-4)}`,
        onPress: () => {
          try {
            console.log('📸 Navigating to image upload for selected service:', service._id);
            router.push({
              pathname: './ImageUpload',
              params: { 
                service: JSON.stringify(service)
              }
            });
          } catch (error) {
            console.error('Navigation error:', error);
            Alert.alert('Error', 'Failed to open image upload');
          }
        }
      }));
      
      Alert.alert(
        'Select Service',
        'Which service would you like to upload images for?',
        [...serviceOptions, { text: 'Cancel', style: 'cancel' }]
      );
    }
  };

  // Handle manual refresh button press
  const handleRefreshPress = () => {
    setRefreshing(true);
    fetchAssignedServices();
  };

  // Navigate to profile or settings - FIXED
  const handleProfilePress = () => {
    if (user) {
      try {
        router.push({
          pathname: './Workerdetails',
          params: { 
            user: JSON.stringify(user)
          }
        });
      } catch (error) {
        console.error('Profile navigation error:', error);
        Alert.alert('Error', 'Failed to open profile');
      }
    }
  };

  // Navigate to all services - FIXED
  const handleViewAllServices = () => {
    try {
      router.push('./ServiceList');
    } catch (error) {
      console.error('Service list navigation error:', error);
      Alert.alert('Error', 'Failed to open service list');
    }
  };

  // Calculate statistics
  const getStats = () => {
    const total = assignedServices.length;
    const active = assignedServices.filter(s => 
      s.status === 'in_progress' || s.status === 'assigned' || s.status === 'active'
    ).length;
    const completed = assignedServices.filter(s => 
      s.status === 'completed'
    ).length;
    const pending = assignedServices.filter(s => 
      s.status === 'pending'
    ).length;
    
    return { total, active, completed, pending };
  };

  // Show loading screen while initializing
  if (!user && loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.darkBlue} />
        <Text style={[styles.loadingText, { color: colors.darkBlue, marginTop: 20 }]}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

  const stats = getStats();

  // Render logout modal for web
  const renderLogoutModal = () => {
    if (!showLogoutModal) return null;
    
    return (
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.white, borderColor: colors.darkBlue, borderWidth: 2 }]}>
          <Text style={[styles.modalTitle, { color: colors.darkBlue }]}>
            Logout
          </Text>
          <Text style={[styles.modalMessage, { color: colors.darkGray }]}>
            Are you sure you want to logout?
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.gray }]}
              onPress={cancelLogout}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.danger }]}
              onPress={performLogout}
            >
              <Text style={styles.modalButtonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar backgroundColor={colors.darkBlue} barStyle="light-content" />
      
      {/* Header Section */}
      <View style={[styles.header, { backgroundColor: colors.darkBlue }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleProfilePress} style={styles.userInfo}>
            <Text style={[styles.headerTitle, { color: colors.white }]}>
              Worker Dashboard
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.white, opacity: 0.9 }]}>
              Welcome, {user?.username || 'Worker'}
            </Text>
            {user?.contactNumber && (
              <Text style={[styles.headerContact, { color: colors.white, opacity: 0.8 }]}>
                📱 {user.contactNumber}
              </Text>
            )}
          </TouchableOpacity>
          
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={handleLogout}
              style={[styles.logoutButton, { backgroundColor: colors.danger }]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.buttonText}>Logout</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.darkBlue]}
            tintColor={colors.darkBlue}
          />
        }
      >
        {/* Dashboard Stats */}
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: colors.white }]}>
            <Text style={[styles.statNumber, { color: colors.darkBlue }]}>
              {stats.total}
            </Text>
            <Text style={[styles.statLabel, { color: colors.gray }]}>
              Total Assigned
            </Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: colors.white }]}>
            <Text style={[styles.statNumber, { color: colors.success }]}>
              {stats.active}
            </Text>
            <Text style={[styles.statLabel, { color: colors.gray }]}>
              Active
            </Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: colors.white }]}>
            <Text style={[styles.statNumber, { color: colors.info }]}>
              {stats.completed}
            </Text>
            <Text style={[styles.statLabel, { color: colors.gray }]}>
              Completed
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: colors.darkBlue }]}
            onPress={handleViewAllServices}
          >
            <Text style={styles.actionButtonText}>📋 All Services</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: colors.darkBlueLight }]}
            onPress={handleUploadImages}
          >
            <Text style={styles.actionButtonText}>
              📸 Upload Images
            </Text>
          </TouchableOpacity>
        </View>

        {/* Services Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>
            📋 My Assigned Services ({stats.total})
          </Text>
          
          <TouchableOpacity
            onPress={handleRefreshPress}
            style={[styles.refreshButton, { backgroundColor: colors.darkBlue }]}
            disabled={refreshing}
          >
            <Text style={styles.refreshButtonText}>
              {refreshing ? '🔄 Refreshing...' : '🔄 Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Error Message */}
        {error && (
          <View style={[styles.errorContainer, { backgroundColor: colors.white }]}>
            <Text style={[styles.errorText, { color: colors.danger }]}>
              ⚠️ {error}
            </Text>
            <TouchableOpacity
              onPress={fetchAssignedServices}
              style={[styles.retryButton, { backgroundColor: colors.danger }]}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Loading State */}
        {loading && !refreshing && assignedServices.length === 0 ? (
          <View style={styles.loadingView}>
            <ActivityIndicator size="large" color={colors.darkBlue} />
            <Text style={[styles.loadingText, { color: colors.gray }]}>
              Loading services...
            </Text>
          </View>
        ) : assignedServices.length === 0 ? (
          /* Empty State */
          <View style={[styles.emptyState, { backgroundColor: colors.white }]}>
            <Text style={[styles.emptyStateIcon, { color: colors.gray }]}>
              📭
            </Text>
            <Text style={[styles.emptyStateText, { color: colors.darkBlue }]}>
              No Assigned Services
            </Text>
            <Text style={[styles.emptyStateSubtext, { color: colors.gray }]}>
              You don't have any services assigned to you yet.
              {'\n'}
              Check back later or contact your supervisor.
            </Text>
          </View>
        ) : (
          /* Services List */
          assignedServices.map((service: Service) => (
            <TouchableOpacity
              key={`service-${service._id}`}
              onPress={() => handleServicePress(service)}
              style={[styles.serviceCard, { backgroundColor: colors.white }]}
              activeOpacity={0.7}
            >
              {/* Service Header with Status */}
              <View style={styles.serviceHeader}>
                <View style={styles.serviceTitleContainer}>
                  <Text style={[styles.serviceName, { color: colors.darkBlue }]} numberOfLines={1}>
                    {service.businessName || 'Unnamed Service'}
                  </Text>
                  <Text style={[styles.serviceId, { color: colors.gray }]}>
                    #{service._id.slice(-6)}
                  </Text>
                </View>
                
                <View style={[
                  styles.statusBadge, 
                  { backgroundColor: getStatusColor(service.status) }
                ]}>
                  <Text style={styles.statusText}>
                    {getStatusText(service.status)}
                  </Text>
                </View>
              </View>
              
              {/* Service Type */}
              <Text style={[styles.serviceType, { color: colors.gray }]}>
                <Text style={styles.boldText}>Service Type:</Text>{' '}
                {service.serviceType === 'other' 
                  ? (service.customServiceType || 'Custom Service')
                  : service.serviceType}
              </Text>
              
              {/* Service Description */}
              {service.description && (
                <Text style={[styles.serviceDescription, { color: colors.darkGray }]} numberOfLines={2}>
                  {service.description}
                </Text>
              )}
              
              {/* Service Details */}
              <View style={styles.serviceDetails}>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.gray }]}>
                    Quantity
                  </Text>
                  <Text style={[styles.detailValue, { color: colors.darkBlue }]}>
                    {service.quantity || 0}
                  </Text>
                </View>
                
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.gray }]}>
                    Due Date
                  </Text>
                  <Text style={[styles.detailValue, { color: colors.darkBlue }]}>
                    {formatDate(service.endDate)}
                  </Text>
                </View>
              </View>
              
              {/* Location */}
              {service.location?.address && (
                <Text style={[styles.locationText, { color: colors.gray }]} numberOfLines={1}>
                  📍 {service.location.address}
                </Text>
              )}
              
              {/* Client Information */}
              <Text style={[styles.clientText, { color: colors.darkGray }]}>
                <Text style={styles.boldText}>Client:</Text>{' '}
                {service.createdBy && typeof service.createdBy === 'object' 
                  ? (service.createdBy.username || service.createdBy.businessName || 'Unknown')
                  : 'Unknown'}
              </Text>
              
              {/* Created Date */}
              <Text style={[styles.dateText, { color: colors.gray }]}>
                Created: {formatDate(service.createdAt)}
              </Text>
            </TouchableOpacity>
          ))
        )}
        
        {/* Footer Spacing */}
        <View style={styles.footerSpacing} />
      </ScrollView>

      {/* Logout Modal for Web */}
      {renderLogoutModal()}
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 16,
    marginTop: 2,
  },
  headerContact: {
    fontSize: 12,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 10,
  },
  refreshButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  errorContainer: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  retryButton: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 12,
  },
  loadingView: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    borderRadius: 10,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  serviceCard: {
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  serviceTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  serviceId: {
    fontSize: 11,
    fontFamily: 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 70,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  serviceType: {
    fontSize: 14,
    marginBottom: 6,
  },
  serviceDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  serviceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 15,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  locationText: {
    fontSize: 12,
    marginBottom: 6,
    fontStyle: 'italic',
  },
  clientText: {
    fontSize: 13,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  boldText: {
    fontWeight: '700',
  },
  footerSpacing: {
    height: 30,
  },
  // Modal styles for web
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    width: Platform.OS === 'web' ? 400 : '80%',
    maxWidth: 400,
    padding: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default WorkerDashboard;