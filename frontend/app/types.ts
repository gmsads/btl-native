// types.ts - COMPLETE FILE with exact types
export interface User {
  _id: string;
  username: string;
  email: string;
  role: 'admin' | 'user' | 'client' | 'owner';
  contactNumber?: string;
  businessName?: string;
  createdAt: string;
  ownerLevel?: 'standard' | 'premium' | 'enterprise';
  name?: string;
  subscriptionStatus?: 'active' | 'inactive' | 'expired' | undefined; // EXACT TYPE
  subscriptionExpiry?: string;
  isActive?: boolean;
  updatedAt?: string;
  formattedContactNumber?: string;
}

export interface Coordinates {
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
}

export interface ServiceImage {
  url: string;
  caption?: string;
  takenAt?: string;
  createdAt?: string;
  latitude?: number;
  longitude?: number;
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  locationAddress?: string;
  fileName?: string;
  fileSize?: number;
  imageType?: string;
  uploadedBy?: string;
  _id?: string;
}

export interface MeterReading {
  _id?: string;
  startReading: number;
  endReading: number;
  date: string;
  dayNumber?: number;
}

export interface ServiceLocation {
  address?: string;
  type?: string;
  coordinates?: Coordinates;
  latitude?: number;
  longitude?: number;
}

export interface ServiceDetailsService {
  _id: string;
  businessName: string;
  serviceType: string;
  customServiceType?: string;
  quantity: number;
  startDate?: string;
  deliveryDate?: string;
  status: 'active' | 'pending' | 'completed' | 'assigned' | 'cancelled';
  description: string;
  createdBy: User;
  assignedTo?: User;
  images?: ServiceImage[];
  location?: ServiceLocation;
  meterReadings?: MeterReading[];
  createdAt: string;
  contactNumber?: string;
  completionDate?: string;
  updatedAt?: string;
  assignedAt?: string;
  deadline?: string;
  notes?: string;
  priority?: 'low' | 'medium' | 'high';
  progress?: number;
  price?: number;
  instructions?: string;
  isCompleted?: boolean;
  clientName?: string;
  clientContactNumber?: string;
  clientEmail?: string;
  serviceName?: string;
}

export type Service = ServiceDetailsService;

// ... rest of your types remain the same ...
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  user?: T;
  users?: T;
  services?: T;
  service?: T;
  token?: string;
  count?: number;
  total?: number;
  page?: number;
  limit?: number;
  pages?: number;
  [key: string]: any;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  timestamp: number;
  address?: string;
}

export interface ImageUploadData {
  uri: string;
  type: string;
  name: string;
}

export interface ServiceFilter {
  status?: string;
  assignedTo?: string;
  createdBy?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface ServiceStats {
  total: number;
  active: number;
  pending: number;
  completed: number;
  cancelled: number;
}

export interface ServiceFormData {
  businessName: string;
  serviceType: string;
  customServiceType?: string;
  quantity: number;
  startDate?: string;
  deliveryDate?: string;
  description: string;
  assignedTo?: string;
  location?: ServiceLocation;
  contactNumber?: string;
  clientName?: string;
  clientContactNumber?: string;
  clientEmail?: string;
  priority?: 'low' | 'medium' | 'high';
  instructions?: string;
}

export interface AuthCredentials {
  username?: string;
  email?: string;
  contactNumber?: string;
  password: string;
  role?: 'admin' | 'user' | 'client' | 'owner';
  businessName?: string;
  ownerLevel?: 'standard' | 'premium' | 'enterprise';
}

export interface UserUpdateData {
  username?: string;
  email?: string;
  contactNumber?: string;
  businessName?: string;
  name?: string;
}

export interface NavigationRouteParams {
  service?: Service;
  serviceId?: string;
  user?: User;
  refresh?: boolean;
  tab?: string;
}

export interface CameraOptions {
  quality?: number;
  base64?: boolean;
  exif?: boolean;
  skipProcessing?: boolean;
}

export interface ImagePickerOptions {
  mediaType?: 'photo' | 'video' | 'mixed';
  allowsMultipleSelection?: boolean;
  quality?: number;
  base64?: boolean;
  exif?: boolean;
}