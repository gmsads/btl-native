import React, { useCallback, useEffect, useState, useMemo, memo } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Keyboard
} from 'react-native';
import Entypo from 'react-native-vector-icons/Entypo';
import Icon from 'react-native-vector-icons/MaterialIcons';
import api, { User, ApiResponse } from './utils/api';

// Types
interface VehicleDetails {
  vehicleNumber: string;
  supplierName: string;
}

interface Worker {
  _id: string;
  workerName: string;
  contactNumber: string;
  aadharNumber: string;
  email?: string;
  address: string;
  serviceType: string;
  vehicleDetails?: VehicleDetails;
  createdAt: string;
  updatedAt?: string;
  username?: string;
  name?: string;
}

interface FormData {
  workerName: string;
  contactNumber: string;
  aadharNumber: string;
  email: string;
  address: string;
  serviceType: string;
  vehicleDetails: VehicleDetails;
}

interface WorkerDetailsProps {
  colors?: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    secondaryLight: string;
    secondaryDark: string;
    olive: string;
    oliveLight: string;
    oliveDark: string;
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
  };
  isMobile?: boolean;
}

// Same Dark Blue Theme Colors as Admin Dashboard
const defaultColors = {
  primary: '#01311F',
  primaryLight: '#1a4731',
  primaryDark: '#001a0f',
  secondary: '#C6AA58',
  secondaryLight: '#d4b96a',
  secondaryDark: '#b8994a',
  olive: '#808000',
  oliveLight: '#9a9a2e',
  oliveDark: '#666600',
  // DARK BLUE COLOR FOR ALL CARDS (same as admin)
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

// Get screen dimensions
const { width, height } = Dimensions.get('window');

// Define column widths for simple table layout
const COLUMN_WIDTHS = {
  serial: 50,
  name: 200,
  contact: 120,
  aadhar: 150,
  actions: 120,
};

// Define sortable fields
type SortableField = keyof Pick<Worker, 'workerName' | 'contactNumber' | 'aadharNumber'>;

const WorkerDetails: React.FC<WorkerDetailsProps> = ({ colors = defaultColors, isMobile = false }) => {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState<Worker | null>(null);
  const [formData, setFormData] = useState<FormData>({
    workerName: '',
    contactNumber: '',
    aadharNumber: '',
    email: '',
    address: '',
    serviceType: '',
    vehicleDetails: {
      vehicleNumber: '',
      supplierName: ''
    }
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortableField>('workerName');
  const [sortDirection, setSortDirection] = useState<'ascending' | 'descending'>('ascending');

  // Service types
  const serviceTypes = [
    'mobile-vans',
    'look-walkers', 
    'try-cycle',
    'auto-booming',
    'auto-stickers',
    'auto-tops',
    'rounds',
    'digital-wall-poster',
    'pole-boards',
    'no-parking-boards',
    'other'
  ];

  useEffect(() => {
    fetchWorkers();
  }, []);

  // ================== FETCH ALL WORKERS ==================
  const fetchWorkers = async () => {
    setLoading(true);
    try {
      console.log('🌐 Fetching workers...');
      
      const response = await api.workers.getAllWorkers();
      console.log('📥 Workers response:', response);

      let workersArray: any[] = [];

      if (Array.isArray(response)) {
        workersArray = response;
      } 
      else if (response && typeof response === 'object' && 'data' in response && Array.isArray((response as any).data)) {
        workersArray = (response as any).data;
      }
      else if (response && typeof response === 'object' && 'workers' in response && Array.isArray((response as any).workers)) {
        workersArray = (response as any).workers;
      }
      else if (response && typeof response === 'object' && 'success' in response && 'data' in response && Array.isArray((response as any).data)) {
        workersArray = (response as any).data;
      }
      else if (response && typeof response === 'object') {
        for (const key in response) {
          if (Object.prototype.hasOwnProperty.call(response, key) && Array.isArray((response as any)[key])) {
            workersArray = (response as any)[key];
            break;
          }
        }
      }

      if (workersArray.length > 0) {
        const transformedWorkers: Worker[] = workersArray.map((item: any) => ({
          _id: item._id || '',
          workerName: item.workerName || item.username || item.name || '',
          contactNumber: item.contactNumber || '',
          aadharNumber: item.aadharNumber || '',
          email: item.email || '',
          address: item.address || '',
          serviceType: item.serviceType || '',
          vehicleDetails: item.vehicleDetails || {
            vehicleNumber: '',
            supplierName: ''
          },
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
        }));
        setWorkers(transformedWorkers);
        console.log('✅ Workers loaded:', transformedWorkers.length);
      } else {
        console.log('⚠️ No workers found in response');
        setWorkers([]);
      }
    } catch (error: any) {
      console.error('❌ Error fetching workers:', error);
      
      Alert.alert(
        'Connection Error',
        error.message || 'Failed to connect to server. Please try again.',
        [
          { text: 'OK', style: 'cancel' },
          { text: 'Retry', onPress: () => fetchWorkers() }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  // Sort and filter workers
  const filteredAndSortedWorkers = useMemo(() => {
    let result = [...workers];
    
    if (searchQuery && searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(worker =>
        (worker.workerName && worker.workerName.toLowerCase().includes(query)) ||
        (worker.contactNumber && worker.contactNumber.includes(query)) ||
        (worker.aadharNumber && worker.aadharNumber.includes(query)) ||
        (worker.email && worker.email.toLowerCase().includes(query)) ||
        (worker.serviceType && worker.serviceType.toLowerCase().includes(query))
      );
    }
    
    result.sort((a, b) => {
      const aValue = String(a[sortField] || '');
      const bValue = String(b[sortField] || '');
      
      if (aValue < bValue) return sortDirection === 'ascending' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'ascending' ? 1 : -1;
      return 0;
    });
    
    return result;
  }, [workers, searchQuery, sortField, sortDirection]);

  const handleSort = (field: SortableField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'ascending' ? 'descending' : 'ascending');
    } else {
      setSortField(field);
      setSortDirection('ascending');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.workerName || !formData.workerName.trim()) {
      newErrors.workerName = 'Worker name is required';
    }
    if (!formData.contactNumber || !formData.contactNumber.trim()) {
      newErrors.contactNumber = 'Contact number is required';
    }
    if (!formData.aadharNumber || !formData.aadharNumber.trim()) {
      newErrors.aadharNumber = 'Aadhar number is required';
    }
    if (!formData.address || !formData.address.trim()) {
      newErrors.address = 'Address is required';
    }
    if (!formData.serviceType) {
      newErrors.serviceType = 'Service type is required';
    }
    
    if (formData.email && formData.email.trim() !== '' && 
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    
    if (formData.serviceType === 'mobile-vans') {
      if (!formData.vehicleDetails.vehicleNumber || !formData.vehicleDetails.vehicleNumber.trim()) {
        newErrors.vehicleNumber = 'Vehicle number is required for mobile vans';
      }
      if (!formData.vehicleDetails.supplierName || !formData.vehicleDetails.supplierName.trim()) {
        newErrors.supplierName = 'Supplier name is required for mobile vans';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = useCallback((field: string, value: string) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...(prev[parent as keyof FormData] as any),
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }

    const errorKey = field.includes('.') ? field.split('.')[1] : field;
    setErrors(prev => {
      if (prev[errorKey]) {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      }
      return prev;
    });
  }, []);

  // ================== CREATE OR UPDATE WORKER ==================
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setFormLoading(true);
    try {
      const payload = {
        ...formData,
        contactNumber: formData.contactNumber.replace(/\D/g, ''),
        aadharNumber: formData.aadharNumber.replace(/\s/g, '')
      };

      if (editingWorker) {
        console.log('🔄 Updating worker:', editingWorker._id);
        
        const response = await api.admin.updateUser(editingWorker._id, {
          username: formData.workerName,
          email: formData.email,
          contactNumber: formData.contactNumber,
          role: 'user',
          businessName: formData.serviceType,
          isActive: true
        });

        console.log('📦 Update response:', response);

        if (response && response.success) {
          Alert.alert('Success', 'Worker updated successfully!');
          resetForm();
          setEditingWorker(null);
          fetchWorkers();
          setShowForm(false);
        } else {
          throw new Error((response && response.message) || 'Update failed');
        }
      } else {
        console.log('➕ Creating new worker');
        
        const response = await api.admin.createUser({
          username: formData.workerName,
          email: formData.email,
          password: 'default123',
          contactNumber: formData.contactNumber,
          role: 'user',
          businessName: formData.serviceType
        });

        console.log('📦 Create response:', response);

        if (response && response.success) {
          Alert.alert('Success', 'Worker added successfully!');
          resetForm();
          fetchWorkers();
          setShowForm(false);
        } else {
          throw new Error((response && response.message) || 'Creation failed');
        }
      }
    } catch (error: any) {
      console.error('❌ Error saving worker:', error);
      
      Alert.alert(
        'Error', 
        error.message || 'Failed to save worker. Please try again.',
        [
          { text: 'OK', style: 'cancel' },
          { text: 'Retry', onPress: () => handleSubmit() }
        ]
      );
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = useCallback(() => {
    setFormData({
      workerName: '',
      contactNumber: '',
      aadharNumber: '',
      email: '',
      address: '',
      serviceType: '',
      vehicleDetails: {
        vehicleNumber: '',
        supplierName: ''
      }
    });
    setErrors({});
  }, []);

  const handleEdit = (worker: Worker) => {
    setFormData({
      workerName: worker.workerName || '',
      contactNumber: worker.contactNumber || '',
      aadharNumber: worker.aadharNumber || '',
      email: worker.email || '',
      address: worker.address || '',
      serviceType: worker.serviceType || '',
      vehicleDetails: worker.vehicleDetails || {
        vehicleNumber: '',
        supplierName: ''
      }
    });
    setEditingWorker(worker);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Delete Worker',
      'Are you sure you want to delete this worker?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const response = await api.admin.deleteUser(id);
              
              if (response && response.success) {
                Alert.alert('Success', 'Worker deleted successfully!');
                fetchWorkers();
              } else {
                throw new Error((response && response.message) || 'Delete failed');
              }
            } catch (error: any) {
              console.error('❌ Error deleting worker:', error);
              Alert.alert('Error', error.message || 'Failed to delete worker. Please try again.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleViewDetails = (worker: Worker) => {
    setModalData(worker);
    setShowModal(true);
  };

  const handleCancel = useCallback(() => {
    resetForm();
    setEditingWorker(null);
    setShowForm(false);
  }, [resetForm]);

  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getServiceTypeLabel = (type: string): string => {
    if (!type) return 'N/A';
    return type.replace(/-/g, ' ').toUpperCase();
  };

  // ================== WORKER FORM MODAL ==================
  const WorkerForm = memo(({ 
    visible, 
    onCancel, 
    onSubmit, 
    formData, 
    errors, 
    formLoading, 
    editingWorker,
    onInputChange,
    serviceTypesList
  }: {
    visible: boolean;
    onCancel: () => void;
    onSubmit: () => void;
    formData: FormData;
    errors: Record<string, string>;
    formLoading: boolean;
    editingWorker: Worker | null;
    onInputChange: (field: string, value: string) => void;
    serviceTypesList: string[];
  }) => (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onCancel}
    >
      <View style={[styles.modalFormOverlay, { backgroundColor: 'rgba(30, 58, 138, 0.6)' }]}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
        >
          <View style={[styles.modalFormContainer, { backgroundColor: colors.white }]}>
            <View style={[styles.formHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.formTitle, { color: colors.darkBlue }]}>
                {editingWorker ? 'Edit Worker' : 'Add New Worker'}
              </Text>
              <TouchableOpacity onPress={onCancel} disabled={formLoading}>
                <Icon name="close" size={24} color={colors.textLight} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.formContent}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
              {/* Worker Name */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Worker Name *</Text>
                <TextInput
                  style={[
                    styles.input, 
                    { 
                      borderColor: colors.border, 
                      backgroundColor: colors.lightGrey,
                      color: colors.text 
                    },
                    errors.workerName && { borderColor: colors.danger }
                  ]}
                  value={formData.workerName}
                  onChangeText={(value) => onInputChange('workerName', value)}
                  placeholder="Enter worker name"
                  placeholderTextColor={colors.textLight}
                  editable={!formLoading}
                />
                {errors.workerName && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.workerName}</Text>}
              </View>

              {/* Contact Number */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Contact Number *</Text>
                <TextInput
                  style={[
                    styles.input, 
                    { 
                      borderColor: colors.border, 
                      backgroundColor: colors.lightGrey,
                      color: colors.text 
                    },
                    errors.contactNumber && { borderColor: colors.danger }
                  ]}
                  value={formData.contactNumber}
                  onChangeText={(value) => onInputChange('contactNumber', value)}
                  placeholder="Enter contact number"
                  placeholderTextColor={colors.textLight}
                  keyboardType="phone-pad"
                  editable={!formLoading}
                />
                {errors.contactNumber && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.contactNumber}</Text>}
              </View>

              {/* Aadhar Number */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Aadhar Number *</Text>
                <TextInput
                  style={[
                    styles.input, 
                    { 
                      borderColor: colors.border, 
                      backgroundColor: colors.lightGrey,
                      color: colors.text 
                    },
                    errors.aadharNumber && { borderColor: colors.danger }
                  ]}
                  value={formData.aadharNumber}
                  onChangeText={(value) => onInputChange('aadharNumber', value)}
                  placeholder="Enter Aadhar number"
                  placeholderTextColor={colors.textLight}
                  keyboardType="numeric"
                  editable={!formLoading}
                />
                {errors.aadharNumber && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.aadharNumber}</Text>}
              </View>

              {/* Email */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Email (Optional)</Text>
                <TextInput
                  style={[
                    styles.input, 
                    { 
                      borderColor: colors.border, 
                      backgroundColor: colors.lightGrey,
                      color: colors.text 
                    },
                    errors.email && { borderColor: colors.danger }
                  ]}
                  value={formData.email}
                  onChangeText={(value) => onInputChange('email', value)}
                  placeholder="Enter email address"
                  placeholderTextColor={colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!formLoading}
                />
                {errors.email && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.email}</Text>}
              </View>

              {/* Address */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Address *</Text>
                <TextInput
                  style={[
                    styles.textArea, 
                    { 
                      borderColor: colors.border, 
                      backgroundColor: colors.lightGrey,
                      color: colors.text 
                    },
                    errors.address && { borderColor: colors.danger }
                  ]}
                  value={formData.address}
                  onChangeText={(value) => onInputChange('address', value)}
                  placeholder="Enter full address"
                  placeholderTextColor={colors.textLight}
                  multiline
                  numberOfLines={3}
                  editable={!formLoading}
                />
                {errors.address && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.address}</Text>}
              </View>

              {/* Service Type */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Service Type *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.serviceTypeScroll}>
                  <View style={styles.serviceTypeRow}>
                    {serviceTypesList.map((type) => (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.serviceTypeButton,
                          { borderColor: colors.border, backgroundColor: colors.white },
                          formData.serviceType === type && { backgroundColor: colors.darkBlue, borderColor: colors.darkBlue }
                        ]}
                        onPress={() => onInputChange('serviceType', type)}
                        disabled={formLoading}
                      >
                        <Text style={[
                          styles.serviceTypeText,
                          { color: colors.text },
                          formData.serviceType === type && { color: colors.white }
                        ]}>
                          {getServiceTypeLabel(type)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
                {errors.serviceType && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.serviceType}</Text>}
              </View>

              {/* Vehicle Details for Mobile Vans */}
              {formData.serviceType === 'mobile-vans' && (
                <View style={[styles.vehicleDetailsContainer, { backgroundColor: colors.lightGrey, borderColor: colors.border }]}>
                  <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>Vehicle Details (Required for Mobile Vans)</Text>
                  
                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: colors.text }]}>Vehicle Number *</Text>
                    <TextInput
                      style={[
                        styles.input, 
                        { 
                          borderColor: colors.border, 
                          backgroundColor: colors.white,
                          color: colors.text 
                        },
                        errors.vehicleNumber && { borderColor: colors.danger }
                      ]}
                      value={formData.vehicleDetails.vehicleNumber}
                      onChangeText={(value) => onInputChange('vehicleDetails.vehicleNumber', value)}
                      placeholder="Enter vehicle number"
                      placeholderTextColor={colors.textLight}
                      editable={!formLoading}
                    />
                    {errors.vehicleNumber && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.vehicleNumber}</Text>}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.inputLabel, { color: colors.text }]}>Supplier Name *</Text>
                    <TextInput
                      style={[
                        styles.input, 
                        { 
                          borderColor: colors.border, 
                          backgroundColor: colors.white,
                          color: colors.text 
                        },
                        errors.supplierName && { borderColor: colors.danger }
                      ]}
                      value={formData.vehicleDetails.supplierName}
                      onChangeText={(value) => onInputChange('vehicleDetails.supplierName', value)}
                      placeholder="Enter supplier name"
                      placeholderTextColor={colors.textLight}
                      editable={!formLoading}
                    />
                    {errors.supplierName && <Text style={[styles.errorText, { color: colors.danger }]}>{errors.supplierName}</Text>}
                  </View>
                </View>
              )}

              {/* Form Buttons */}
              <View style={styles.formButtons}>
                <TouchableOpacity
                  style={[
                    styles.button, 
                    styles.submitButton, 
                    { backgroundColor: colors.darkBlue },
                    formLoading && { opacity: 0.7 }
                  ]}
                  onPress={onSubmit}
                  disabled={formLoading}
                >
                  {formLoading ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={[styles.submitButtonText, { color: colors.white }]}>
                      {editingWorker ? 'Update Worker' : 'Add Worker'}
                    </Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton, { backgroundColor: colors.textLight }]}
                  onPress={onCancel}
                  disabled={formLoading}
                >
                  <Text style={[styles.cancelButtonText, { color: colors.white }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  ));

  // ================== WORKER DETAILS MODAL ==================
  const WorkerModal = memo(({ visible, onClose, data }: { 
    visible: boolean; 
    onClose: () => void; 
    data: Worker | null;
  }) => (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={[styles.modalOverlay, { backgroundColor: 'rgba(30, 58, 138, 0.6)' }]}>
        <View style={[styles.modalContent, { backgroundColor: colors.white, borderColor: colors.darkBlue, borderWidth: 2 }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.darkBlue }]}>Worker Details</Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="close" size={24} color={colors.textLight} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {data && (
              <>
                {/* Personal Information */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>Personal Information</Text>
                  
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Icon name="person" size={20} color={colors.darkBlue} />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoLabel, { color: colors.textLight }]}>Worker Name</Text>
                      <Text style={[styles.infoValue, { color: colors.text }]}>{data.workerName}</Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Icon name="phone" size={20} color={colors.darkBlue} />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoLabel, { color: colors.textLight }]}>Contact Number</Text>
                      <Text style={[styles.infoValue, { color: colors.text }]}>{data.contactNumber}</Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Entypo name="credit-card" size={20} color={colors.darkBlue} />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoLabel, { color: colors.textLight }]}>Aadhar Number</Text>
                      <Text style={[styles.infoValue, { color: colors.text }]}>{data.aadharNumber}</Text>
                    </View>
                  </View>

                  {data.email && (
                    <View style={styles.infoRow}>
                      <View style={styles.infoIcon}>
                        <Icon name="email" size={20} color={colors.darkBlue} />
                      </View>
                      <View style={styles.infoContent}>
                        <Text style={[styles.infoLabel, { color: colors.textLight }]}>Email</Text>
                        <Text style={[styles.infoValue, { color: colors.text }]}>{data.email}</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Service Information */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>Service Information</Text>
                  
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Icon name="work" size={20} color={colors.darkBlue} />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoLabel, { color: colors.textLight }]}>Service Type</Text>
                      <Text style={[
                        styles.serviceTypeValue, 
                        { backgroundColor: colors.darkBlue, color: colors.white }
                      ]}>
                        {getServiceTypeLabel(data.serviceType)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Icon name="location-on" size={20} color={colors.darkBlue} />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={[styles.infoLabel, { color: colors.textLight }]}>Address</Text>
                      <Text style={[styles.infoValue, styles.addressText, { color: colors.text }]}>
                        {data.address}
                      </Text>
                    </View>
                  </View>

                  {data.serviceType === 'mobile-vans' && data.vehicleDetails && (
                    <>
                      <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                          <Icon name="directions-car" size={20} color={colors.darkBlue} />
                        </View>
                        <View style={styles.infoContent}>
                          <Text style={[styles.infoLabel, { color: colors.textLight }]}>Vehicle Number</Text>
                          <Text style={[styles.infoValue, { color: colors.text }]}>
                            {data.vehicleDetails.vehicleNumber}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                          <Icon name="person" size={20} color={colors.darkBlue} />
                        </View>
                        <View style={styles.infoContent}>
                          <Text style={[styles.infoLabel, { color: colors.textLight }]}>Supplier Name</Text>
                          <Text style={[styles.infoValue, { color: colors.text }]}>
                            {data.vehicleDetails.supplierName}
                          </Text>
                        </View>
                      </View>
                    </>
                  )}
                </View>

                {/* Timestamps */}
                <View style={styles.modalSection}>
                  <Text style={[styles.sectionTitle, { color: colors.darkBlue }]}>Timestamps</Text>
                  <View style={[styles.timestampContainer, { backgroundColor: colors.lightGrey, borderColor: colors.border }]}>
                    <View style={styles.timestampRow}>
                      <Text style={[styles.timestampLabel, { color: colors.textLight }]}>Created On:</Text>
                      <Text style={[styles.timestampValue, { color: colors.text }]}>
                        {new Date(data.createdAt).toLocaleDateString('en-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </View>
                    <View style={styles.timestampRow}>
                      <Text style={[styles.timestampLabel, { color: colors.textLight }]}>Last Updated:</Text>
                      <Text style={[styles.timestampValue, { color: colors.text }]}>
                        {data.updatedAt ? new Date(data.updatedAt).toLocaleDateString('en-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>
              </>
            )}
          </ScrollView>

          <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.darkBlue }]}
              onPress={onClose}
            >
              <Text style={[styles.modalButtonText, { color: colors.white }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  ));

  // Table Header Component
  const TableHeader = ({ label, field, sortable = true, width }: { 
    label: string, 
    field: SortableField | string, 
    sortable?: boolean,
    width: number 
  }) => {
    const isSortable = sortable && (field === 'workerName' || field === 'contactNumber' || field === 'aadharNumber');
    
    return (
      <View style={[styles.tableHeaderCell, { width, backgroundColor: colors.darkBlue }]}>
        <TouchableOpacity
          style={styles.tableHeaderTouchable}
          onPress={() => isSortable && handleSort(field as SortableField)}
          disabled={!isSortable}
        >
          <Text style={[styles.tableHeaderText, { color: colors.white }]} numberOfLines={1}>{label}</Text>
          {isSortable && sortField === field && (
            <Icon 
              name={sortDirection === 'ascending' ? 'arrow-drop-up' : 'arrow-drop-down'} 
              size={20} 
              color={colors.white} 
            />
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Table Row Component
  const TableRow = ({ worker, index }: { worker: Worker, index: number }) => (
    <View style={[
      styles.tableRow,
      { borderBottomColor: colors.border },
      index % 2 === 0 ? { backgroundColor: colors.white } : { backgroundColor: colors.lightGrey }
    ]}>
      {/* Serial Number */}
      <View style={[styles.tableCell, { width: COLUMN_WIDTHS.serial }]}>
        <Text style={[styles.tableCellText, { color: colors.text }]}>
          {index + 1}
        </Text>
      </View>
      
      {/* Worker Name */}
      <View style={[styles.tableCell, styles.workerNameCell, { width: COLUMN_WIDTHS.name }]}>
        <Text style={[styles.workerNameText, { color: colors.darkBlue }]} numberOfLines={1}>{worker.workerName}</Text>
        {worker.email && worker.email.trim() !== '' && (
          <Text style={[styles.emailText, { color: colors.textLight }]} numberOfLines={1}>{worker.email}</Text>
        )}
      </View>
      
      {/* Contact */}
      <View style={[styles.tableCell, { width: COLUMN_WIDTHS.contact }]}>
        <Text style={[styles.tableCellText, { color: colors.text }]} numberOfLines={1}>{worker.contactNumber}</Text>
      </View>

      {/* Aadhar Number */}
      <View style={[styles.tableCell, { width: COLUMN_WIDTHS.aadhar }]}>
        <Text style={[styles.tableCellText, { color: colors.text }]} numberOfLines={1}>{worker.aadharNumber}</Text>
      </View>
      
      {/* Actions */}
      <View style={[styles.tableCell, { width: COLUMN_WIDTHS.actions }]}>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.viewAction, { backgroundColor: colors.info }]}
            onPress={() => handleViewDetails(worker)}
          >
            <Icon name="visibility" size={16} color={colors.white} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.editAction, { backgroundColor: colors.success }]}
            onPress={() => handleEdit(worker)}
          >
            <Icon name="edit" size={16} color={colors.white} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteAction, { backgroundColor: colors.danger }]}
            onPress={() => handleDelete(worker._id)}
          >
            <Icon name="delete" size={16} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar backgroundColor={colors.darkBlue} barStyle="light-content" />
      
      {/* Header with Worker Details and Add Button */}
      <View style={[styles.header, { backgroundColor: colors.white, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.darkBlue }]}>Worker Details</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.darkBlue }]}
          onPress={() => {
            resetForm();
            setEditingWorker(null);
            setShowForm(true);
          }}
        >
          <Icon name="add" size={20} color={colors.white} />
          <Text style={[styles.addButtonText, { color: colors.white }]}>Add New Worker</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.white, borderBottomColor: colors.border }]}>
        <View style={[styles.searchInputContainer, { backgroundColor: colors.lightGrey }]}>
          <Icon name="search" size={20} color={colors.textLight} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search workers..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="close" size={20} color={colors.textLight} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Workers Table */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.darkBlue} />
          <Text style={[styles.loadingText, { color: colors.textLight }]}>Loading workers...</Text>
        </View>
      ) : filteredAndSortedWorkers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="people" size={48} color={colors.textLight} />
          <Text style={[styles.emptyTitle, { color: colors.darkBlue }]}>No workers found</Text>
          <Text style={[styles.emptyText, { color: colors.textLight }]}>
            {searchQuery ? 'Try a different search term' : 'Add your first worker to get started'}
          </Text>
          <TouchableOpacity
            style={[styles.button, styles.retryButton, { backgroundColor: colors.darkBlue }]}
            onPress={() => fetchWorkers()}
          >
            <Text style={[styles.retryButtonText, { color: colors.white }]}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.tableContainer, { backgroundColor: colors.white, borderColor: colors.border }]}>
          {/* Main Horizontal ScrollView wrapping BOTH header and body */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={true}
            style={styles.horizontalScrollView}
          >
            <View style={styles.tableContent}>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <TableHeader label="S.I" field="serial" sortable={false} width={COLUMN_WIDTHS.serial} />
                <TableHeader label="Worker Name" field="workerName" width={COLUMN_WIDTHS.name} />
                <TableHeader label="Contact" field="contactNumber" width={COLUMN_WIDTHS.contact} />
                <TableHeader label="Aadhar" field="aadharNumber" width={COLUMN_WIDTHS.aadhar} />
                <TableHeader label="Actions" field="actions" sortable={false} width={COLUMN_WIDTHS.actions} />
              </View>

              {/* Table Body */}
              <View style={styles.tableBody}>
                {filteredAndSortedWorkers.map((worker, index) => (
                  <TableRow key={worker._id} worker={worker} index={index} />
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      )}

      {/* Worker Form Modal */}
      <WorkerForm
        visible={showForm}
        onCancel={handleCancel}
        onSubmit={handleSubmit}
        formData={formData}
        errors={errors}
        formLoading={formLoading}
        editingWorker={editingWorker}
        onInputChange={handleInputChange}
        serviceTypesList={serviceTypes}
      />

      {/* Worker Details Modal */}
      <WorkerModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        data={modalData}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  searchContainer: {
    padding: 16,
    borderBottomWidth: 1,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  tableContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
  },
  horizontalScrollView: {
    flex: 1,
  },
  tableContent: {
    minWidth: COLUMN_WIDTHS.serial + COLUMN_WIDTHS.name + COLUMN_WIDTHS.contact + COLUMN_WIDTHS.aadhar + COLUMN_WIDTHS.actions,
  },
  tableHeader: {
    flexDirection: 'row',
  },
  tableHeaderCell: {
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 12,
  },
  tableHeaderTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableHeaderText: {
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
    marginRight: 4,
  },
  tableBody: {
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    minHeight: 50,
    borderBottomWidth: 1,
  },
  tableCell: {
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  tableCellText: {
    fontSize: 12,
    textAlign: 'center',
  },
  workerNameCell: {
    alignItems: 'flex-start',
  },
  workerNameText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'left',
  },
  emailText: {
    fontSize: 11,
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  actionButton: {
    width: 28,
    height: 28,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAction: {},
  editAction: {},
  deleteAction: {},
  // Modal Form Styles
  modalFormOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalFormContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.85,
    width: '100%',
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  formContent: {
    padding: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 12,
    marginTop: 5,
  },
  serviceTypeScroll: {
    flexGrow: 0,
    marginTop: 8,
  },
  serviceTypeRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    gap: 8,
  },
  serviceTypeButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  serviceTypeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  vehicleDetailsContainer: {
    padding: 15,
    borderRadius: 6,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 20,
  },
  submitButton: {
    flex: 1,
  },
  cancelButton: {
    flex: 1,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButtonText: {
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
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    borderRadius: 15,
    width: '100%',
    maxHeight: '90%',
    overflow: 'hidden',
    borderWidth: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  modalBody: {
    padding: 20,
  },
  modalSection: {
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  infoIcon: {
    width: 24,
    alignItems: 'center',
    marginTop: 2,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  serviceTypeValue: {
    fontSize: 16,
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  addressText: {
    fontSize: 14,
    lineHeight: 20,
  },
  timestampContainer: {
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
  },
  timestampRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timestampLabel: {
    fontSize: 14,
  },
  timestampValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  modalButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default WorkerDetails;