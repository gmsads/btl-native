import React from 'react';
import {
  ActivityIndicator,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { ServiceDetailsService } from './types'; // Or '../types'

// FIX: Import using require to avoid TypeScript error
// @ts-ignore
const Icon = require('react-native-vector-icons/MaterialIcons').default;

// Types - Use the imported type
interface ServiceListProps {
  services: ServiceDetailsService[];
  loading: boolean;
  onServiceSelect: (service: ServiceDetailsService) => void;
  onRefresh: () => void;
  showAssignedOnly: boolean;
}

// Color palette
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
};

const ServiceList: React.FC<ServiceListProps> = ({
  services,
  loading,
  onServiceSelect,
  onRefresh,
  showAssignedOnly,
}) => {
  const windowWidth = Dimensions.get('window').width;
  const isMobile = windowWidth < 768;

  // Calculate image progress (uploaded/total)
  const getImageProgress = (service: ServiceDetailsService): string => {
    const uploadedCount = service.images?.length || 0;
    const totalQuantity = service.quantity || 0;
    
    if (!totalQuantity || totalQuantity === 0) {
      return `${uploadedCount} images`;
    }
    
    return `${uploadedCount}/${totalQuantity} images`;
  };

  // Get progress color based on completion percentage
  const getProgressColor = (service: ServiceDetailsService): string => {
    const uploadedCount = service.images?.length || 0;
    const totalQuantity = service.quantity || 0;
    
    if (!totalQuantity || totalQuantity === 0) {
      return colors.info;
    }
    
    const progress = (uploadedCount / totalQuantity) * 100;
    
    if (progress >= 100) {
      return colors.success;
    } else if (progress >= 50) {
      return colors.warning;
    } else {
      return colors.danger;
    }
  };

  // Determine service status based on image progress
  const getServiceStatus = (service: ServiceDetailsService): string => {
    const uploadedCount = service.images?.length || 0;
    const totalQuantity = service.quantity || 0;
    
    if (totalQuantity > 0 && uploadedCount >= totalQuantity) {
      return 'completed';
    }
    
    return service.status || 'pending';
  };

  const calculateDuration = (startDate?: string, deliveryDate?: string): string => {
    if (!startDate || !deliveryDate) return 'N/A';
    const start = new Date(startDate);
    const delivery = new Date(deliveryDate);
    const days = Math.ceil((delivery.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return `${days} day${days !== 1 ? 's' : ''}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading services...</Text>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (services.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Icon name="list-alt" size={48} color={colors.textLight} />
          <Text style={styles.emptyTitle}>
            {showAssignedOnly ? 'No services assigned to you yet' : 'No services found'}
          </Text>
          <Text style={styles.emptyText}>
            {showAssignedOnly 
              ? 'Wait for admin to assign services to you' 
              : 'Create your first service to get started'
            }
          </Text>
          {!showAssignedOnly && (
            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.secondary }]}
              onPress={onRefresh}
            >
              <Icon name="refresh" size={20} color={colors.primary} />
              <Text style={[styles.buttonText, { color: colors.primary }]}>
                Refresh Services
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const ServiceCard = ({ service }: { service: ServiceDetailsService }) => {
    const imageProgress = getImageProgress(service);
    const progressColor = getProgressColor(service);
    const serviceStatus = getServiceStatus(service);
    const duration = calculateDuration(service.startDate, service.deliveryDate);

    return (
      <TouchableOpacity
        style={styles.serviceCard}
        activeOpacity={0.7}
        onPress={() => onServiceSelect(service)}
      >
        {/* Header with business name and status */}
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Text style={styles.businessName} numberOfLines={1}>
              {service.businessName}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(serviceStatus) }]}>
              <Text style={styles.statusText}>{serviceStatus.toUpperCase()}</Text>
            </View>
          </View>
          
          {service.assignedTo && (
            <View style={styles.assignedBadge}>
              <Icon name="check-circle" size={12} color={colors.white} />
              <Text style={styles.assignedText}>ASSIGNED TO YOU</Text>
            </View>
          )}
        </View>

        {/* Service details */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Service Type</Text>
            <Text style={styles.detailValue}>
              {service.serviceType === 'other' 
                ? service.customServiceType 
                : service.serviceType}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Quantity</Text>
            <Text style={styles.detailValue}>{service.quantity || '0'}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>{duration}</Text>
          </View>
        </View>

        {/* Created by info */}
        <Text style={styles.createdByText}>
          <Text style={styles.createdByLabel}>Created by:</Text>{' '}
          {service.createdBy.username} • {service.createdBy.email}
        </Text>

        {service.assignedTo && (
          <Text style={styles.assignedToText}>
            <Text style={styles.assignedToLabel}>Assigned to:</Text>{' '}
            {service.assignedTo.username} • {service.assignedTo.email}
          </Text>
        )}

        {/* Description */}
        <Text style={styles.description} numberOfLines={3}>
          {service.description}
        </Text>

        {/* Additional info */}
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Icon name="location-on" size={14} color={colors.primary} />
            <Text style={styles.infoText} numberOfLines={1}>
              {service.location?.address || 'Address not specified'}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Icon name="calendar-today" size={14} color={colors.primary} />
            <Text style={styles.infoText}>
              {service.startDate ? formatDate(service.startDate) : 'N/A'}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Icon name="event" size={14} color={colors.primary} />
            <Text style={styles.infoText}>
              {service.deliveryDate ? formatDate(service.deliveryDate) : 'N/A'}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Icon name="phone" size={14} color={colors.primary} />
            <Text style={styles.infoText}>
              {service.contactNumber || 'Not provided'}
            </Text>
          </View>
        </View>

        {/* Footer with date and image progress */}
        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>
            {formatDate(service.createdAt)}
          </Text>
          <View style={[styles.progressBadge, { backgroundColor: progressColor }]}>
            <Icon name="photo" size={12} color={colors.white} />
            <Text style={styles.progressText}>{imageProgress}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case 'active':
        return colors.success;
      case 'pending':
        return colors.warning;
      case 'completed':
        return colors.info;
      default:
        return colors.textLight;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {showAssignedOnly ? 'My Assigned Services' : 'All Services'} ({services.length})
        </Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.secondary }]}
          onPress={onRefresh}
        >
          <Icon name="refresh" size={20} color={colors.primary} />
          <Text style={[styles.buttonText, { color: colors.primary }]}>
            Refresh
          </Text>
        </TouchableOpacity>
      </View>

      {/* Services List */}
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {services.map((service) => (
          <ServiceCard key={service._id} service={service} />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 60,
  },
  loadingText: {
    fontSize: 18,
    color: colors.textLight,
    marginBottom: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 60,
  },
  emptyTitle: {
    fontSize: 18,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: colors.textLight,
    marginBottom: 20,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    flex: 1,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 6,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  serviceCard: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  businessName: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.success,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  assignedText: {
    fontSize: 11,
    color: colors.white,
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  detailItem: {
    minWidth: 100,
    flex: 1,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  createdByText: {
    fontSize: 14,
    color: colors.textLight,
    marginBottom: 8,
  },
  createdByLabel: {
    fontWeight: '600',
  },
  assignedToText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '600',
    marginBottom: 8,
  },
  assignedToLabel: {
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
    marginVertical: 12,
  },
  infoGrid: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    color: colors.text,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dateText: {
    fontSize: 13,
    color: colors.textLight,
  },
  progressBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  progressText: {
    fontSize: 12,
    color: colors.white,
    fontWeight: '700',
  },
});

export default ServiceList;