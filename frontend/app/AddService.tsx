import React, { useEffect, useState, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Keyboard,
  FlatList
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './utils/api';

interface Location {
  address: string;
}

interface AddServiceProps {
  onSuccess: () => void;
  onClientAdded?: () => void;
}

export interface AddServiceRef {
  refreshClients: () => void;
}

interface FormData {
  businessName: string;
  ownerName: string;
  serviceType: string;
  customServiceType: string;
  description: string;
  contactNumber: string;
  quantity: string;
  locations: Location[];
  startDate: string;
  endDate: string;
}

interface LocationData {
  type: 'automatic' | 'manual';
  coordinates: {
    lat: number | null;
    lng: number | null;
  };
  address: string;
}

interface Client {
  _id: string;
  username: string;
  businessName?: string;
  contactNumber?: string;
}

// Service type mapping for display
const serviceTypeDisplay: { [key: string]: string } = {
  'pole-boards': 'Pole Boards',
  'mobile-vans': 'Mobile Vans',
  'look-walkers': 'Look Walkers',
  'try-cycle': 'Try Cycle',
  'auto-booming': 'Auto Booming',
  'auto-stickers': 'Auto Stickers',
  'auto-tops': 'Auto Tops',
  'rounds': 'Rounds',
  'digital-wall-poster': 'Digital Wall Poster',
  'no-parking-boards': 'No Parking Boards',
  'other': 'Other'
};

const AddService = forwardRef<AddServiceRef, AddServiceProps>(({ onSuccess, onClientAdded }, ref) => {
  const [formData, setFormData] = useState<FormData>({
    businessName: '',
    ownerName: '',
    serviceType: 'pole-boards',
    customServiceType: '',
    description: '',
    contactNumber: '',
    quantity: '1',
    locations: [{ address: '' }],
    startDate: '',
    endDate: ''
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [serviceTypes, setServiceTypes] = useState<string[]>([]);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [selectedServiceIndex, setSelectedServiceIndex] = useState<number>(0);

  // STATE FOR CLIENTS DROPDOWN
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [businessSearchText, setBusinessSearchText] = useState('');

  const scrollViewRef = useRef<ScrollView>(null);

  // Filtered clients based on search
  const filteredClients = clients.filter(client => 
    client.businessName?.toLowerCase().includes(businessSearchText.toLowerCase()) ||
    client.username.toLowerCase().includes(businessSearchText.toLowerCase())
  );

  const fetchClients = async () => {
    setLoadingClients(true);
    try {
      const response = await api.admin.getUsers();
      
      if (response.success && response.users) {
        const clientList: Client[] = response.users
          .filter(user => user.role === 'client' && user.businessName)
          .map(user => ({
            _id: user._id,
            username: user.username,
            businessName: user.businessName,
            contactNumber: user.contactNumber
          }));
        
        setClients(clientList);
        console.log(`✅ Loaded ${clientList.length} clients for dropdown`);
        
        if (onClientAdded) {
          onClientAdded();
        }
      }
    } catch (error) {
      console.error('❌ Error fetching clients:', error);
    } finally {
      setLoadingClients(false);
    }
  };

  useImperativeHandle(ref, () => ({
    refreshClients: () => {
      fetchClients();
    }
  }));

  useEffect(() => {
    fetchServiceTypes();
    loadUserData();
    fetchClients();

    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  const loadUserData = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user_data');
      if (userStr) {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
      }
    } catch (error) {
      console.error('❌ Error loading user data:', error);
    }
  };

  const fetchServiceTypes = () => {
    const types = [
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
    setServiceTypes(types);
  };

  const requiresEndDate = () => {
    const typesRequiringEndDate = ['mobile-vans', 'look-walkers', 'try-cycle', 'auto-booming'];
    return typesRequiringEndDate.includes(formData.serviceType);
  };

  const calculateDays = (): number => {
    if (!formData.startDate || !formData.endDate) return 0;
    
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (start.getTime() === today.getTime()) {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } else {
      const diffTime = Math.abs(end.getTime() - start.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleClientSelect = (client: Client) => {
    setFormData(prev => ({
      ...prev,
      businessName: client.businessName || '',
      ownerName: client.username,
      contactNumber: client.contactNumber || prev.contactNumber
    }));
    setBusinessSearchText('');
    setShowClientDropdown(false);
  };

  const handleLocationChange = (index: number, value: string) => {
    const updatedLocations = [...formData.locations];
    updatedLocations[index] = { address: value };
    setFormData(prev => ({
      ...prev,
      locations: updatedLocations
    }));
  };

  const addLocation = () => {
    setFormData(prev => ({
      ...prev,
      locations: [...prev.locations, { address: '' }]
    }));
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const removeLocation = (index: number) => {
    if (formData.locations.length > 1) {
      const updatedLocations = formData.locations.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        locations: updatedLocations
      }));
    }
  };

  const formatDateForInput = (date: Date): string => {
    return date.toISOString().split('T')[0];
  };

  const handleStartDateChange = (selectedDate?: Date) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      setTempStartDate(selectedDate);
      const formattedDate = formatDateForInput(selectedDate);
      handleChange('startDate', formattedDate);
      
      if (formData.endDate && new Date(formData.endDate) <= selectedDate) {
        handleChange('endDate', '');
      }
    }
  };

  const handleEndDateChange = (selectedDate?: Date) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setTempEndDate(selectedDate);
      const formattedDate = formatDateForInput(selectedDate);
      handleChange('endDate', formattedDate);
    }
  };

  const validateForm = (): boolean => {
    if (!formData.businessName.trim()) {
      setMessage('Business name is required');
      setMessageType('error');
      return false;
    }

    if (!formData.ownerName.trim()) {
      setMessage('Owner name is required');
      setMessageType('error');
      return false;
    }

    if (!formData.description.trim()) {
      setMessage('Description is required');
      setMessageType('error');
      return false;
    }

    if (!formData.contactNumber.trim()) {
      setMessage('Contact number is required');
      setMessageType('error');
      return false;
    }

    const quantityNum = parseInt(formData.quantity);
    if (isNaN(quantityNum) || quantityNum < 1) {
      setMessage('Valid quantity is required (minimum 1)');
      setMessageType('error');
      return false;
    }

    const validLocations = formData.locations.filter(loc => loc.address.trim());
    if (validLocations.length === 0) {
      setMessage('At least one location address is required');
      setMessageType('error');
      return false;
    }

    if (!formData.startDate) {
      setMessage('Start date is required');
      setMessageType('error');
      return false;
    }

    if (requiresEndDate() && !formData.endDate) {
      setMessage('End date is required for this service type');
      setMessageType('error');
      return false;
    }

    if (formData.endDate && formData.startDate) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);
      
      if (endDate <= startDate) {
        setMessage('End date must be after start date');
        setMessageType('error');
        return false;
      }
    }

    if (!serviceTypes.includes(formData.serviceType)) {
      setMessage('Invalid service type selected');
      setMessageType('error');
      return false;
    }

    if (formData.serviceType === 'other' && !formData.customServiceType.trim()) {
      setMessage('Please specify the custom service type');
      setMessageType('error');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    setMessage('');
    
    if (!validateForm()) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setLoading(true);

    try {
      const userStr = await AsyncStorage.getItem('user_data');
      let user = null;
      if (userStr) {
        try {
          user = JSON.parse(userStr);
        } catch (e) {
          console.error('Failed to parse user data:', e);
        }
      }

      if (!user) {
        setMessage('User not authenticated. Please login again.');
        setMessageType('error');
        setLoading(false);
        return;
      }

      const quantityNum = parseInt(formData.quantity);

      const mainLocation: LocationData = {
        type: 'manual',
        coordinates: { lat: null, lng: null },
        address: formData.locations[0].address.trim() || 'Address not provided'
      };

      const additionalLocations: LocationData[] = formData.locations
        .slice(1)
        .filter(loc => loc.address.trim())
        .map(loc => ({
          type: 'manual',
          coordinates: { lat: null, lng: null },
          address: loc.address.trim()
        }));

      const submitData: any = {
        businessName: formData.businessName.trim(),
        ownerName: formData.ownerName.trim(),
        serviceType: formData.serviceType,
        description: formData.description.trim(),
        contactNumber: formData.contactNumber.trim(),
        quantity: quantityNum,
        startDate: formData.startDate,
        location: mainLocation,
        additionalLocations: additionalLocations
      };

      if (formData.endDate) {
        submitData.endDate = formData.endDate;
      }

      if (formData.serviceType === 'other' && formData.customServiceType.trim()) {
        submitData.customServiceType = formData.customServiceType.trim();
      }

      const response = await api.services.createService(submitData);
      
      if (response && response.success === true) {
        setMessage('✅ Service added successfully!');
        setMessageType('success');
        
        setFormData({
          businessName: '',
          ownerName: '',
          serviceType: 'pole-boards',
          customServiceType: '',
          description: '',
          contactNumber: '',
          quantity: '1',
          locations: [{ address: '' }],
          startDate: '',
          endDate: ''
        });

        setTimeout(() => {
          onSuccess();
        }, 1500);
      } else {
        const errorMessage = response?.message || 'Failed to add service. Please try again.';
        setMessage(`❌ ${errorMessage}`);
        setMessageType('error');
      }
    } catch (error: any) {
      console.error('❌ ERROR ADDING SERVICE:', error);
      
      let errorMsg = 'Error adding service. Please try again.';
      
      if (error.response) {
        const serverError = error.response.data;
        errorMsg = `Server error: ${serverError?.message || 'Unknown error'}`;
      } else if (error.request) {
        errorMsg = 'No response from server. Check your connection.';
      } else if (error.message) {
        errorMsg = `Error: ${error.message}`;
      }
      
      setMessage(`❌ ${errorMsg}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const formatServiceType = (type: string): string => {
    return serviceTypeDisplay[type] || type.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const renderDatePicker = (isStartDate: boolean) => (
    <Modal
      visible={isStartDate ? showStartDatePicker : showEndDatePicker}
      transparent={true}
      animationType="slide"
      onRequestClose={() => isStartDate ? setShowStartDatePicker(false) : setShowEndDatePicker(false)}
    >
      <TouchableWithoutFeedback onPress={() => isStartDate ? setShowStartDatePicker(false) : setShowEndDatePicker(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.datePickerModal}>
              <Text style={styles.datePickerTitle}>
                Select {isStartDate ? 'Start' : 'End'} Date
              </Text>
              
              <View style={styles.dateInputRow}>
                <Text style={styles.dateInputLabel}>Year:</Text>
                <TextInput
                  style={styles.dateInputField}
                  placeholder="YYYY"
                  keyboardType="numeric"
                  maxLength={4}
                  value={isStartDate ? 
                    (tempStartDate ? tempStartDate.getFullYear().toString() : '') : 
                    (tempEndDate ? tempEndDate.getFullYear().toString() : '')}
                  onChangeText={(text) => {
                    const date = isStartDate ? new Date(tempStartDate) : new Date(tempEndDate);
                    const year = parseInt(text) || new Date().getFullYear();
                    date.setFullYear(year);
                    isStartDate ? setTempStartDate(date) : setTempEndDate(date);
                  }}
                />
              </View>
              
              <View style={styles.dateInputRow}>
                <Text style={styles.dateInputLabel}>Month:</Text>
                <TextInput
                  style={styles.dateInputField}
                  placeholder="MM"
                  keyboardType="numeric"
                  maxLength={2}
                  value={isStartDate ? 
                    (tempStartDate ? (tempStartDate.getMonth() + 1).toString().padStart(2, '0') : '') : 
                    (tempEndDate ? (tempEndDate.getMonth() + 1).toString().padStart(2, '0') : '')}
                  onChangeText={(text) => {
                    const date = isStartDate ? new Date(tempStartDate) : new Date(tempEndDate);
                    const month = (parseInt(text) || 1) - 1;
                    date.setMonth(month);
                    isStartDate ? setTempStartDate(date) : setTempEndDate(date);
                  }}
                />
              </View>
              
              <View style={styles.dateInputRow}>
                <Text style={styles.dateInputLabel}>Day:</Text>
                <TextInput
                  style={styles.dateInputField}
                  placeholder="DD"
                  keyboardType="numeric"
                  maxLength={2}
                  value={isStartDate ? 
                    (tempStartDate ? tempStartDate.getDate().toString().padStart(2, '0') : '') : 
                    (tempEndDate ? tempEndDate.getDate().toString().padStart(2, '0') : '')}
                  onChangeText={(text) => {
                    const date = isStartDate ? new Date(tempStartDate) : new Date(tempEndDate);
                    const day = parseInt(text) || 1;
                    date.setDate(day);
                    isStartDate ? setTempStartDate(date) : setTempEndDate(date);
                  }}
                />
              </View>
              
              <View style={styles.datePickerButtons}>
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.cancelButton]}
                  onPress={() => isStartDate ? setShowStartDatePicker(false) : setShowEndDatePicker(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.confirmButton]}
                  onPress={() => isStartDate ? handleStartDateChange(tempStartDate) : handleEndDateChange(tempEndDate)}
                >
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const handleInputFocus = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 300);
  };

  // Calculate total quantity
  const totalQuantity = parseInt(formData.quantity) || 0;

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        bounces={true}
      >
        <View style={styles.formContainer}>
          <Text style={styles.title}>Add New Service</Text>

          {message ? (
            <View style={[
              styles.messageContainer,
              messageType === 'success' ? styles.successMessage : styles.errorMessage
            ]}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          ) : null}

          {/* Business Information Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Business Information</Text>
            
            {/* Business Name with Search */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Business Name *</Text>
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  value={formData.businessName || businessSearchText}
                  onChangeText={(text) => {
                    setBusinessSearchText(text);
                    setShowClientDropdown(true);
                    if (!text) {
                      handleChange('businessName', '');
                    }
                  }}
                  placeholder="Search or select a business..."
                  placeholderTextColor="#999"
                  onFocus={() => setShowClientDropdown(true)}
                />
                <TouchableOpacity 
                  style={styles.searchIconButton}
                  onPress={() => setShowClientDropdown(!showClientDropdown)}
                >
                  <Text style={styles.searchIcon}>🔍</Text>
                </TouchableOpacity>
              </View>

              {showClientDropdown && (
                <View style={styles.clientDropdownList}>
                  {loadingClients ? (
                    <View style={styles.loadingClients}>
                      <ActivityIndicator size="small" color="#2E7D32" />
                      <Text style={styles.loadingClientsText}>Loading clients...</Text>
                    </View>
                  ) : filteredClients.length > 0 ? (
                    <FlatList
                      data={filteredClients}
                      keyExtractor={(item) => item._id}
                      nestedScrollEnabled={true}
                      style={styles.clientDropdownScroll}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={styles.clientDropdownItem}
                          onPress={() => handleClientSelect(item)}
                        >
                          <Text style={styles.clientName}>{item.businessName}</Text>
                          <Text style={styles.clientDetail}>Owner: {item.username}</Text>
                          {item.contactNumber && (
                            <Text style={styles.clientDetail}>📞 {item.contactNumber}</Text>
                          )}
                        </TouchableOpacity>
                      )}
                    />
                  ) : (
                    <View style={styles.noClients}>
                      <Text style={styles.noClientsText}>No clients found</Text>
                    </View>
                  )}
                </View>
              )}
              
              <Text style={styles.orText}>OR</Text>
              
              <TextInput
                style={styles.input}
                value={formData.businessName}
                onChangeText={(text) => {
                  handleChange('businessName', text);
                  setBusinessSearchText('');
                }}
                placeholder="Enter business name"
                placeholderTextColor="#999"
                onFocus={handleInputFocus}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Owner Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.ownerName}
                onChangeText={(text) => handleChange('ownerName', text)}
                placeholder="Enter owner/client name"
                placeholderTextColor="#999"
                onFocus={handleInputFocus}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Number *</Text>
              <TextInput
                style={styles.input}
                value={formData.contactNumber}
                onChangeText={(text) => handleChange('contactNumber', text)}
                placeholder="Enter contact number"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                onFocus={handleInputFocus}
              />
            </View>
          </View>

          {/* Services with Locations Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Services with Locations</Text>
            <Text style={styles.sectionSubtitle}>(Each service needs its own location)</Text>

            {/* Service Type and Quantity Row */}
            <View style={styles.serviceRow}>
              <View style={styles.serviceTypeColumn}>
                <Text style={styles.label}>Service Type 1</Text>
                <TouchableOpacity 
                  style={styles.serviceTypeButton}
                  onPress={() => {
                    // Show service type selection modal or dropdown
                  }}
                >
                  <Text style={styles.serviceTypeButtonText}>
                    {formatServiceType(formData.serviceType)}
                  </Text>
                  <Text style={styles.dropdownIcon}>▼</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.quantityColumn}>
                <Text style={styles.label}>Quantity</Text>
                <TextInput
                  style={styles.quantityInput}
                  value={formData.quantity}
                  onChangeText={(text) => handleChange('quantity', text)}
                  placeholder="1"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Location for this service */}
            <View style={styles.locationSection}>
              <Text style={styles.locationTitle}>📍 Location for this Service</Text>
              <TextInput
                style={styles.locationInput}
                value={formData.locations[0]?.address || ''}
                onChangeText={(text) => handleLocationChange(0, text)}
                placeholder="Enter location for Pole Boards"
                placeholderTextColor="#999"
              />
              <Text style={styles.locationHint}>This location is specific to this service type</Text>
            </View>

            {/* Additional Services */}
            {formData.locations.slice(1).map((location, idx) => (
              <View key={idx + 1} style={styles.additionalServiceCard}>
                <View style={styles.serviceRow}>
                  <View style={styles.serviceTypeColumn}>
                    <Text style={styles.label}>Service Type {idx + 2}</Text>
                    <TouchableOpacity style={styles.serviceTypeButton}>
                      <Text style={styles.serviceTypeButtonText}>
                        {formatServiceType(formData.serviceType)}
                      </Text>
                      <Text style={styles.dropdownIcon}>▼</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.quantityColumn}>
                    <Text style={styles.label}>Quantity</Text>
                    <TextInput
                      style={styles.quantityInput}
                      value={formData.quantity}
                      editable={false}
                      placeholderTextColor="#999"
                    />
                  </View>
                  <TouchableOpacity 
                    style={styles.removeServiceButton}
                    onPress={() => removeLocation(idx + 1)}
                  >
                    <Text style={styles.removeServiceText}>✕</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.locationSection}>
                  <Text style={styles.locationTitle}>📍 Location for this Service</Text>
                  <TextInput
                    style={styles.locationInput}
                    value={location.address}
                    onChangeText={(text) => handleLocationChange(idx + 1, text)}
                    placeholder="Enter location for this service"
                    placeholderTextColor="#999"
                  />
                  <Text style={styles.locationHint}>This location is specific to this service type</Text>
                </View>
              </View>
            ))}

            <TouchableOpacity style={styles.addServiceButton} onPress={addLocation}>
              <Text style={styles.addServiceText}>+ Add Another Service with Location</Text>
            </TouchableOpacity>

            <View style={styles.totalQuantityContainer}>
              <Text style={styles.totalQuantityText}>Total Quantity: {totalQuantity} units</Text>
            </View>
          </View>

          {/* Description Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description *</Text>
            <TextInput
              style={styles.descriptionInput}
              value={formData.description}
              onChangeText={(text) => handleChange('description', text)}
              placeholder="Describe the service requirements..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Schedule Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Schedule</Text>

            <View style={styles.dateRow}>
              <Text style={styles.label}>Start Date *</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => setShowStartDatePicker(true)}
              >
                <Text style={[
                  styles.dateText,
                  !formData.startDate && styles.placeholderText
                ]}>
                  {formData.startDate || 'MM/DD/YYYY'}
                </Text>
                <Text style={styles.calendarIcon}>📅</Text>
              </TouchableOpacity>
            </View>

            {requiresEndDate() && (
              <View style={styles.dateRow}>
                <Text style={styles.label}>End Date *</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowEndDatePicker(true)}
                >
                  <Text style={[
                    styles.dateText,
                    !formData.endDate && styles.placeholderText
                  ]}>
                    {formData.endDate || 'MM/DD/YYYY'}
                  </Text>
                  <Text style={styles.calendarIcon}>📅</Text>
                </TouchableOpacity>
              </View>
            )}

            {requiresEndDate() && formData.startDate && formData.endDate && (
              <View style={styles.durationBox}>
                <Text style={styles.durationText}>
                  📅 Service Duration: {calculateDays()} days
                </Text>
              </View>
            )}

            {renderDatePicker(true)}
            {renderDatePicker(false)}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>Add Service</Text>
            )}
          </TouchableOpacity>
          
          {keyboardVisible && <View style={styles.keyboardSpacer} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
    flexGrow: 1,
  },
  formContainer: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center',
  },
  messageContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  successMessage: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#A5D6A7',
  },
  errorMessage: {
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  messageText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    color: '#333',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#333',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  searchInput: {
    flex: 1,
    padding: 12,
    fontSize: 14,
    color: '#333',
  },
  searchIconButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchIcon: {
    fontSize: 16,
    color: '#999',
  },
  orText: {
    textAlign: 'center',
    color: '#999',
    marginVertical: 8,
    fontSize: 12,
  },
  clientDropdownList: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    marginTop: 4,
    marginBottom: 8,
    maxHeight: 200,
  },
  clientDropdownScroll: {
    maxHeight: 200,
  },
  clientDropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  clientName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  clientDetail: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  loadingClients: {
    padding: 20,
    alignItems: 'center',
  },
  loadingClientsText: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
  },
  noClients: {
    padding: 20,
    alignItems: 'center',
  },
  noClientsText: {
    fontSize: 14,
    color: '#999',
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  serviceTypeColumn: {
    flex: 2,
    marginRight: 12,
  },
  quantityColumn: {
    flex: 1,
  },
  serviceTypeButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#ffffff',
  },
  serviceTypeButtonText: {
    fontSize: 14,
    color: '#333',
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    textAlign: 'center',
    backgroundColor: '#ffffff',
    color: '#333',
  },
  dropdownIcon: {
    fontSize: 12,
    color: '#999',
  },
  locationSection: {
    marginBottom: 16,
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  locationInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#333',
    marginBottom: 4,
  },
  locationHint: {
    fontSize: 11,
    color: '#999',
  },
  additionalServiceCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  removeServiceButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFEBEE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeServiceText: {
    fontSize: 16,
    color: '#F44336',
    fontWeight: '600',
  },
  addServiceButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  addServiceText: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
  },
  totalQuantityContainer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  totalQuantityText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'right',
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#333',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  dateRow: {
    marginBottom: 16,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#ffffff',
  },
  dateText: {
    fontSize: 14,
    color: '#333',
  },
  calendarIcon: {
    fontSize: 16,
    color: '#999',
  },
  placeholderText: {
    color: '#999',
  },
  durationBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  durationText: {
    fontSize: 13,
    color: '#1976D2',
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: '#2E7D32',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  keyboardSpacer: {
    height: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 20,
    textAlign: 'center',
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  dateInputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    width: 60,
  },
  dateInputField: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#333',
  },
  datePickerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  datePickerButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
  },
  confirmButton: {
    backgroundColor: '#2E7D32',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AddService;