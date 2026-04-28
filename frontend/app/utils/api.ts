import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Network from 'expo-network';

// ==================== FORCE CONFIGURATION - CHANGE THIS BASED ON YOUR SETUP ====================
// SET THIS TO true IF USING ANDROID EMULATOR, false FOR PHYSICAL DEVICE
const FORCE_EMULATOR_MODE = false;  // ← false for physical device

// YOUR COMPUTER'S IP ADDRESS (from ipconfig) - CORRECTED IP
const COMPUTER_IP = '192.168.29.90';  // ← CORRECTED from 192.168.0.15 to 192.168.29.90

// BACKEND PORT
const BACKEND_PORT = '5002';

// ==================== API URL CONSTRUCTION ====================
let API_BASE_URL = '';

const buildApiUrl = () => {
  if (Platform.OS === 'android') {
    if (FORCE_EMULATOR_MODE) {
      API_BASE_URL = `http://10.0.2.2:${BACKEND_PORT}/api`;
      console.log('📱 FORCED EMULATOR MODE - Using:', API_BASE_URL);
    } else {
      API_BASE_URL = `http://${COMPUTER_IP}:${BACKEND_PORT}/api`;
      console.log('📱 PHYSICAL DEVICE MODE - Using:', API_BASE_URL);
    }
  } else if (Platform.OS === 'ios') {
    if (FORCE_EMULATOR_MODE) {
      API_BASE_URL = `http://localhost:${BACKEND_PORT}/api`;
      console.log('🍎 iOS SIMULATOR MODE - Using:', API_BASE_URL);
    } else {
      API_BASE_URL = `http://${COMPUTER_IP}:${BACKEND_PORT}/api`;
      console.log('📱 PHYSICAL iOS DEVICE - Using:', API_BASE_URL);
    }
  } else {
    API_BASE_URL = `http://${COMPUTER_IP}:${BACKEND_PORT}/api`;
    console.log('🌐 WEB PLATFORM - Using:', API_BASE_URL);
  }
};

// Build the URL immediately
buildApiUrl();

console.log('🚀 FINAL API BASE URL:', API_BASE_URL);
console.log('📱 Platform:', Platform.OS);
console.log('🔧 Emulator Mode:', FORCE_EMULATOR_MODE);
console.log('💻 Computer IP:', COMPUTER_IP);

export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 60000, // Increased to 60 seconds
};

export interface User {
  _id: string;
  username: string;
  email?: string;
  role: 'admin' | 'user' | 'client' | 'owner';
  contactNumber?: string;
  businessName?: string;
  createdAt: string;
  ownerLevel?: 'standard' | 'premium' | 'enterprise';
  subscriptionStatus?: 'active' | 'inactive' | 'expired';
  subscriptionExpiry?: string;
  name?: string;
  isActive?: boolean;
  createdBy?: string;
  workerName?: string;
  aadharNumber?: string;
  address?: string;
  serviceType?: string;
  vehicleDetails?: {
    vehicleNumber: string;
    supplierName: string;
  };
}

export interface Service {
  _id: string;
  businessName: string;
  ownerName: string;
  serviceType: string;
  customServiceType?: string;
  description: string;
  contactNumber: string;
  quantity: number;
  location: {
    type: 'automatic' | 'manual';
    coordinates: {
      lat: number;
      lng: number;
    };
    address: string;
  };
  additionalLocations?: Array<{
    type: 'automatic' | 'manual';
    coordinates: {
      lat: number;
      lng: number;
    };
    address: string;
  }>;
  status: 'pending' | 'active' | 'completed' | 'cancelled' | 'in_progress' | 'assigned';
  images?: Array<{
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
    simpleAddress?: string;
    takenAt?: string;
    createdAt?: string;
    originalName?: string;
    source?: 'camera' | 'gallery' | 'folder' | 'bulk' | 'upload';
    size?: number;
    mimetype?: string;
    uploadedBy?: string;
    uploadedAt?: string;
  }>;
  meterReadings?: Array<{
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
  }>;
  createdBy: User;
  assignedTo?: User;
  startDate: string;
  endDate?: string;
  completionDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalAdmins: number;
  totalWorkers: number;
  totalServices: number;
  servicesByStatus: Array<{ _id: string; count: number }>;
  servicesByUser: Array<any>;
  assignedServices: number;
  unassignedServices: number;
}

export interface OwnerStats {
  totalUsers: number;
  totalWorkers: number;
  totalClients: number;
  totalServices: number;
  servicesByStatus: Array<{ _id: string; count: number }>;
  assignedServices: number;
  unassignedServices: number;
  completionRate?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  token?: string;
  user?: User;
  users?: User[];
  services?: Service[];
  service?: Service;
  images?: any[];
  image?: any;
  meterReading?: any;
  stats?: AdminStats | OwnerStats;
  workers?: User[];
  count?: number;
  total?: number;
  pagination?: {
    currentPage: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    limit: number;
  };
}

export interface UploadImagesResponse {
  images: any[];
  service: Service;
}

export interface ServiceResponse {
  service: Service;
}

export interface ServicesResponse {
  services: Service[];
}

export interface UserResponse {
  user: User;
}

export interface UsersResponse {
  users: User[];
}

export interface MeterReadingResponse {
  meterReading: any;
  service: Service;
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  contactNumber?: string;
  role: 'user' | 'client' | 'admin';
  businessName?: string;
  workerDetails?: {
    aadharNumber?: string;
    address?: string;
    serviceType?: string;
    vehicleDetails?: {
      vehicleNumber: string;
      supplierName: string;
    };
  };
}

export interface UpdateUserData {
  username: string;
  email: string;
  contactNumber?: string;
  role: 'user' | 'client' | 'admin';
  businessName?: string;
  isActive?: boolean;
  workerDetails?: {
    aadharNumber?: string;
    address?: string;
    serviceType?: string;
    vehicleDetails?: {
      vehicleNumber: string;
      supplierName: string;
    };
  };
}

export interface WorkerData {
  username: string;
  email: string;
  password: string;
  contactNumber: string;
  role: 'user';
  businessName?: string;
  workerDetails: {
    aadharNumber: string;
    address: string;
    serviceType: string;
    vehicleDetails?: {
      vehicleNumber: string;
      supplierName: string;
    } | null;
  };
}

export interface UpdateWorkerData {
  username: string;
  email: string;
  contactNumber: string;
  businessName?: string;
  workerDetails: {
    aadharNumber: string;
    address: string;
    serviceType: string;
    vehicleDetails?: {
      vehicleNumber: string;
      supplierName: string;
    } | null;
  };
}

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeout = 60000
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error(`Request timeout (${timeout}ms) - Server at ${url} not responding`);
    }
    throw error;
  }
};

const getAuthToken = async (): Promise<string> => {
  const token = await AsyncStorage.getItem('userToken');
  return token || '';
};

const saveAuthData = async (token: string, user: User) => {
  await AsyncStorage.multiSet([
    ['userToken', token],
    ['auth_token', token],
    ['user_data', JSON.stringify(user)],
    ['is_authenticated', 'true'],
  ]);
};

const clearAuthData = async () => {
  await AsyncStorage.multiRemove([
    'userToken',
    'auth_token',
    'user_data',
    'is_authenticated',
  ]);
};

const auth = {
  login: async (
    contactNumber: string,
    password: string
  ): Promise<ApiResponse<{ token: string; user: User }>> => {
    try {
      const loginUrl = `${API_BASE_URL}/auth/login`;
      console.log('🔐 LOGIN REQUEST:', contactNumber);
      console.log('🌐 Connecting to:', loginUrl);
      console.log('⏱️ Timeout set to: 60 seconds');

      const response = await fetchWithTimeout(loginUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ contactNumber, password }),
      }, 60000);

      console.log('📥 Response status:', response.status);
      
      const text = await response.text();
      console.log('📄 Response received, length:', text.length);

      let data: any;

      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('❌ JSON Parse Error:', parseError);
        console.error('📄 Raw response:', text.substring(0, 500));
        return { 
          success: false, 
          message: 'Invalid server response. Backend returned HTML instead of JSON. Make sure backend is running correctly.' 
        };
      }

      if (data.success && data.token && data.user) {
        await saveAuthData(data.token, data.user);
        console.log('✅ LOGIN SUCCESS');
        return data;
      }

      return { success: false, message: data.message || 'Invalid credentials' };
    } catch (error: any) {
      console.error('❌ LOGIN ERROR:', error.message);
      
      if (error.message.includes('Network') || error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
        return {
          success: false,
          message: `❌ NETWORK ERROR: Cannot connect to ${API_BASE_URL}

🔧 TROUBLESHOOTING STEPS:

1️⃣ CHECK IF BACKEND IS RUNNING:
   - Open Command Prompt
   - Run: curl http://localhost:${BACKEND_PORT}/api/auth/login
   - If no response, start backend with: npm start

2️⃣ FOR ANDROID EMULATOR:
   - Set FORCE_EMULATOR_MODE = true in api.ts
   - Should use: http://10.0.2.2:${BACKEND_PORT}/api

3️⃣ FOR PHYSICAL DEVICE:
   - Set FORCE_EMULATOR_MODE = false in api.ts
   - Make sure phone and computer on same WiFi
   - Computer IP: ${COMPUTER_IP}

4️⃣ WINDOWS FIREWALL (Run as Administrator):
   netsh advfirewall firewall add rule name="Node Backend" dir=in action=allow protocol=TCP localport=${BACKEND_PORT}

5️⃣ BACKEND MUST LISTEN ON 0.0.0.0:
   app.listen(${BACKEND_PORT}, '0.0.0.0', () => console.log('Server running'))

Current settings:
- Platform: ${Platform.OS}
- Emulator Mode: ${FORCE_EMULATOR_MODE}
- Target URL: ${API_BASE_URL}`
        };
      }
      
      if (error.message.includes('timeout')) {
        return {
          success: false,
          message: `⏱️ TIMEOUT ERROR: Server at ${API_BASE_URL} did not respond within 60 seconds.

Possible causes:
- Backend server not running
- Wrong IP address (current: ${COMPUTER_IP})
- Firewall blocking port ${BACKEND_PORT}
- Backend not listening on 0.0.0.0

Run this command to test connection:
curl ${API_BASE_URL}/auth/login`
        };
      }
      
      return {
        success: false,
        message: `❌ ERROR: ${error.message}`,
      };
    }
  },

  register: async (
    username: string,
    contactNumber: string,
    password: string,
    role: 'user' | 'client' | 'owner',
    email?: string,
    businessName?: string,
    ownerLevel?: string
  ): Promise<ApiResponse<{ token: string; user: User }>> => {
    try {
      console.log('📝 REGISTER REQUEST:', username);
      console.log('🌐 Connecting to:', `${API_BASE_URL}/auth/register`);

      const response = await fetchWithTimeout(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          contactNumber,
          password,
          role,
          email,
          businessName,
          ownerLevel,
        }),
      }, 60000);

      const text = await response.text();
      let data: any;

      try {
        data = JSON.parse(text);
      } catch {
        return { success: false, message: 'Invalid server response' };
      }

      if (data.success && data.token && data.user) {
        await saveAuthData(data.token, data.user);
      }

      return data;
    } catch (error: any) {
      console.error('❌ REGISTER ERROR:', error.message);
      return {
        success: false,
        message: error.message.includes('timeout')
          ? 'Server timeout. Backend not responding.'
          : 'Network error. Cannot connect to server.',
      };
    }
  },

  logout: async (): Promise<ApiResponse> => {
    await clearAuthData();
    return { success: true, message: 'Logged out successfully' };
  },

  getMe: async (): Promise<ApiResponse<{ user: User }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET ME ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to get user data',
      };
    }
  },
};

const services = {
  getAssignedToMe: async (): Promise<ApiResponse<ServicesResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('👷 Fetching assigned services for user');
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/assigned-to-me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const text = await response.text();
      console.log('📥 Raw response received');
      
      let data: any;
      
      try {
        data = JSON.parse(text);
      } catch (error) {
        console.error('❌ JSON Parse Error:', error);
        return { success: false, message: 'Invalid server response' };
      }
      
      console.log('✅ ASSIGNED-TO-ME RESPONSE:', {
        success: data.success,
        servicesCount: data.services?.length || 0,
        message: data.message
      });
      
      return data;
    } catch (error: any) {
      console.error('❌ GET ASSIGNED TO ME ERROR:', error.message);
      return {
        success: false,
        message: error.message.includes('timeout')
          ? 'Server timeout. Backend may not be running.'
          : error.message.includes('Network')
          ? 'Network error. Check backend server.'
          : 'Failed to fetch assigned services',
      };
    }
  },

  getServiceById: async (serviceId: string): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('📥 Fetching service data for:', serviceId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      console.log('📤 Service data response received');
      return data;
    } catch (error: any) {
      console.error('❌ GET SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch service',
      };
    }
  },

  uploadImages: async (serviceId: string, images: any[]): Promise<ApiResponse<UploadImagesResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('📤 UPLOADING IMAGES - Service ID:', serviceId);
      console.log('📤 Number of images:', images.length);
      console.log('📤 Token exists:', !!token);
      
      const formData = new FormData();
      
      if (images.length > 0) {
        console.log('📤 First image data:', {
          uri: images[0].uri,
          type: images[0].type,
          name: images[0].name,
          latitude: images[0].latitude,
          longitude: images[0].longitude
        });
      }
      
      images.forEach((image, index) => {
        const imageFile = {
          uri: image.uri,
          type: image.type || 'image/jpeg',
          name: image.name || `image_${Date.now()}_${index}.jpg`,
        };
        
        formData.append('images', imageFile as any);
      });

      images.forEach((image, index) => {
        formData.append('captions[]', image.caption || `Image ${index + 1}`);
        formData.append('latitudes[]', image.latitude ? String(image.latitude) : '');
        formData.append('longitudes[]', image.longitude ? String(image.longitude) : '');
        formData.append('addresses[]', image.locationAddress || '');
        formData.append('sources[]', image.source || 'gallery');
      });

      console.log('📤 Sending to:', `${API_BASE_URL}/services/${serviceId}/images`);
      
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}/images`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: formData,
      });

      console.log('📥 Upload response status:', response.status);
      
      const responseText = await response.text();
      console.log('📥 Upload response received');
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('❌ Failed to parse response as JSON:', e);
        return {
          success: false,
          message: `Server returned invalid JSON: ${responseText.substring(0, 200)}...`,
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('❌ UPLOAD IMAGES ERROR:', error.message);
      console.error('❌ Error details:', error);
      
      if (error.message.includes('Network request failed')) {
        return {
          success: false,
          message: `Network error: Cannot connect to ${API_BASE_URL}. Please check if the backend server is running and the IP address is correct.`
        };
      }
      
      return {
        success: false,
        message: error.message || 'Failed to upload images',
      };
    }
  },

  deleteImage: async (serviceId: string, imageId: string): Promise<ApiResponse<{ success: boolean; message?: string }>> => {
    try {
      const token = await getAuthToken();
      console.log('🗑️ Deleting image:', imageId, 'from service:', serviceId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/images/${imageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }, 60000);

      const responseText = await response.text();
      console.log('📥 Delete image response received');
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('❌ Failed to parse response as JSON:', e);
        return {
          success: false,
          message: `Server returned invalid JSON: ${responseText.substring(0, 100)}...`,
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('❌ DELETE IMAGE ERROR:', error.message);
      return {
        success: false,
        message: error.message || 'Failed to delete image',
      };
    }
  },

  deleteAllImages: async (serviceId: string): Promise<ApiResponse<{ success: boolean; message?: string; deletedCount?: number }>> => {
    try {
      const token = await getAuthToken();
      console.log('🗑️ Deleting all images from service:', serviceId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/images`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }, 60000);

      const responseText = await response.text();
      console.log('📥 Delete all images response received');
      
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        console.error('❌ Failed to parse response as JSON:', e);
        return {
          success: false,
          message: `Server returned invalid JSON: ${responseText.substring(0, 100)}...`,
        };
      }
      
      return data;
    } catch (error: any) {
      console.error('❌ DELETE ALL IMAGES ERROR:', error.message);
      return {
        success: false,
        message: error.message || 'Failed to delete all images',
      };
    }
  },

  getMyServices: async (): Promise<ApiResponse<ServicesResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/my-services`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET MY SERVICES ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch my services',
      };
    }
  },

  getAllServices: async (): Promise<ApiResponse<ServicesResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET ALL SERVICES ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch services',
      };
    }
  },

  createService: async (serviceData: any): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(serviceData),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ CREATE SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to create service',
      };
    }
  },

  updateService: async (serviceId: string, serviceData: any): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(serviceData),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update service',
      };
    }
  },

  updateServiceStatus: async (serviceId: string, status: string): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE SERVICE STATUS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update service status',
      };
    }
  },

  addMeterReading: async (serviceId: string, startReading: number, endReading: number): Promise<ApiResponse<MeterReadingResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/meter-readings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ startReading, endReading }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ ADD METER READING ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to add meter reading',
      };
    }
  },

  assignService: async (serviceId: string, assignedTo: string): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/assign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignedTo }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ ASSIGN SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to assign service',
      };
    }
  },

  unassignService: async (serviceId: string): Promise<ApiResponse<ServiceResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}/unassign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignedTo: null }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UNASSIGN SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to unassign service',
      };
    }
  },

  deleteService: async (serviceId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ DELETE SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete service',
      };
    }
  },

  exportPDF: async (serviceId: string): Promise<{ success: boolean; message?: string; data?: any }> => {
    try {
      const token = await getAuthToken();
      console.log('📥 Downloading PDF for service:', serviceId);
      
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}/export/pdf`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('PDF download failed:', errorText);
        return {
          success: false,
          message: `Failed to download PDF: ${response.status} ${response.statusText}`,
        };
      }

      const blob = await response.blob();
      
      if (Platform.OS === 'web') {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = 'service_report.pdf';
        if (contentDisposition) {
          const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
          if (match && match[1]) {
            filename = match[1].replace(/['"]/g, '');
          }
        }
        
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        return { success: true, message: 'PDF downloaded successfully' };
      }
      
      return { success: true, data: blob };
      
    } catch (error: any) {
      console.error('❌ PDF EXPORT ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to export PDF: ' + error.message,
      };
    }
  },
};

const admin = {
  getUsers: async (): Promise<ApiResponse<UsersResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/users`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET USERS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch users',
      };
    }
  },

  createUser: async (userData: CreateUserData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('📝 Creating user with data:', { 
        ...userData, 
        password: '***' 
      });
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/users`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }, 60000);

      const data = await response.json();
      console.log('📥 Create user response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ CREATE USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to create user: ' + error.message,
      };
    }
  },

  updateUser: async (userId: string, userData: UpdateUserData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('📝 Updating user:', userId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }, 60000);

      const data = await response.json();
      console.log('📥 Update user response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update user: ' + error.message,
      };
    }
  },

  deleteUser: async (userId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ DELETE USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete user',
      };
    }
  },

  getAllServices: async (status?: string): Promise<ApiResponse<ServicesResponse>> => {
    try {
      const token = await getAuthToken();
      const url = status ? `${API_BASE_URL}/admin/services?status=${status}` : `${API_BASE_URL}/admin/services`;
      const response = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET SERVICES ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch services',
      };
    }
  },

  deleteService: async (serviceId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      console.log('🗑️ Admin deleting service:', serviceId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      console.log('📥 Delete service response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ DELETE SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete service: ' + error.message,
      };
    }
  },

  getStats: async (): Promise<ApiResponse<{ stats: AdminStats }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET STATS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch stats',
      };
    }
  },

  getAvailableWorkers: async (): Promise<ApiResponse<{ workers: User[] }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/workers/available`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET AVAILABLE WORKERS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch available workers',
      };
    }
  },

  assignService: async (serviceId: string, workerId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/services/${serviceId}/assign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignedTo: workerId }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ ASSIGN SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to assign service',
      };
    }
  },

  unassignService: async (serviceId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/services/${serviceId}/unassign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UNASSIGN SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to unassign service',
      };
    }
  },
};

const owner = {
  getStats: async (): Promise<ApiResponse<{ stats: OwnerStats }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET OWNER STATS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch owner stats',
      };
    }
  },

  getUsers: async (): Promise<ApiResponse<UsersResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/users`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET OWNER USERS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch owner users',
      };
    }
  },

  createUser: async (userData: CreateUserData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/users`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ CREATE OWNER USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to create user',
      };
    }
  },

  updateUser: async (userId: string, userData: UpdateUserData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE OWNER USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update user',
      };
    }
  },

  deleteUser: async (userId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ DELETE OWNER USER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete user',
      };
    }
  },

  deleteService: async (serviceId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      console.log('🗑️ Owner deleting service:', serviceId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/admin/services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      console.log('📥 Owner delete service response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ OWNER DELETE SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete service: ' + error.message,
      };
    }
  },

  getAllServices: async (status?: string): Promise<ApiResponse<ServicesResponse>> => {
    try {
      const token = await getAuthToken();
      const url = status ? `${API_BASE_URL}/owner/services?status=${status}` : `${API_BASE_URL}/owner/services`;
      const response = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET OWNER SERVICES ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch owner services',
      };
    }
  },

  getAvailableWorkers: async (): Promise<ApiResponse<{ workers: User[] }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/workers/available`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET OWNER AVAILABLE WORKERS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch available workers',
      };
    }
  },

  assignService: async (serviceId: string, workerId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/services/${serviceId}/assign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignedTo: workerId }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ ASSIGN OWNER SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to assign service',
      };
    }
  },

  unassignService: async (serviceId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/services/${serviceId}/assign`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assignedTo: null }),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UNASSIGN OWNER SERVICE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to unassign service',
      };
    }
  },

  getProfile: async (): Promise<ApiResponse<{ profile: User }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET OWNER PROFILE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch owner profile',
      };
    }
  },

  updateProfile: async (profileData: { username: string; email: string; contactNumber?: string; businessName?: string }): Promise<ApiResponse<{ profile: User }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/owner/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE OWNER PROFILE ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update owner profile',
      };
    }
  },
};

const workers = {
  getAllWorkers: async (): Promise<ApiResponse<{ workers: User[] }>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/workers`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET WORKERS ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch workers',
      };
    }
  },

  createWorker: async (workerData: WorkerData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('➕ Creating worker with data:', workerData);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/workers`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(workerData),
      }, 60000);

      const data = await response.json();
      console.log('📥 Create worker response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ CREATE WORKER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to create worker: ' + error.message,
      };
    }
  },

  updateWorker: async (workerId: string, workerData: UpdateWorkerData): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      console.log('🔄 Updating worker:', workerId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/workers/${workerId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(workerData),
      }, 60000);

      const data = await response.json();
      console.log('📥 Update worker response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ UPDATE WORKER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to update worker: ' + error.message,
      };
    }
  },

  deleteWorker: async (workerId: string): Promise<ApiResponse> => {
    try {
      const token = await getAuthToken();
      console.log('🗑️ Deleting worker:', workerId);
      
      const response = await fetchWithTimeout(`${API_BASE_URL}/workers/${workerId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      console.log('📥 Delete worker response:', data);
      return data;
    } catch (error: any) {
      console.error('❌ DELETE WORKER ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to delete worker: ' + error.message,
      };
    }
  },

  getWorkerById: async (workerId: string): Promise<ApiResponse<UserResponse>> => {
    try {
      const token = await getAuthToken();
      const response = await fetchWithTimeout(`${API_BASE_URL}/workers/${workerId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      }, 60000);

      const data = await response.json();
      return data;
    } catch (error: any) {
      console.error('❌ GET WORKER BY ID ERROR:', error.message);
      return {
        success: false,
        message: 'Failed to fetch worker',
      };
    }
  },
};

const api = { 
  auth, 
  admin, 
  services,
  workers,
  owner
};

export default api;