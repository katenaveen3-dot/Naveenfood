export type UserRole =
  | 'donor_individual'
  | 'donor_restaurant'
  | 'ngo_receiver'
  | 'individual_receiver'
  | 'volunteer'
  | 'event_organizer'
  | 'admin';

export const ROLE_LABELS: Record<UserRole, string> = {
  donor_individual: 'Individual Donor',
  donor_restaurant: 'Restaurant / Food Business',
  ngo_receiver: 'NGO / Receiver Organization',
  individual_receiver: 'Individual Food Receiver',
  volunteer: 'Volunteer Courier',
  event_organizer: 'Event Organizer',
  admin: 'Administrator',
};

export type FoodCategory =
  | 'Cooked Meals'
  | 'Bakery & Bread'
  | 'Fresh Produce'
  | 'Packaged Pantry'
  | 'Dairy & Beverages'
  | 'Animal-Safe Surplus';

export type DietaryType = 'Vegetarian' | 'Vegan' | 'Non-Vegetarian';

export type StorageCondition =
  | 'Refrigerated (0-4C)'
  | 'Hot Held (>60C)'
  | 'Ambient Dry'
  | 'Frozen (<-18C)';

export type DonationStatus =
  | 'Available'
  | 'Requested'
  | 'Accepted'
  | 'Volunteer Assigned'
  | 'Collected'
  | 'Delivered'
  | 'Delivery Verified'
  | 'Cancelled'
  | 'Expired';

export type TrackingStage =
  | 'Food Listed'
  | 'Request Accepted'
  | 'Volunteer Assigned'
  | 'Food Collected'
  | 'Food Delivered'
  | 'Delivery Verified';

export interface UserPublic {
  uid: string;
  displayName: string;
  role: UserRole;
  organizationName?: string;
  city?: string;
  verified: boolean;
  suspended: boolean;
  points: number;
  mealsShared: number;
  deliveriesCompleted: number;
  badges: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemoSample?: boolean;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  address?: string;
  updatedAt?: unknown;
}

export interface FoodDonation {
  id: string;
  donorUid: string;
  donorName: string;
  donorType: 'individual' | 'restaurant' | 'event';
  foodName: string;
  description: string;
  imageUrl?: string;
  category: FoodCategory;
  dietaryType: DietaryType;
  quantityKg: number;
  servings: number;
  prepTime: string;
  deadlineTime: string;
  storageCondition: StorageCondition;
  areaLabel: string;
  lat: number;
  lng: number;
  allergens?: string;
  pricingType: 'Free Donation' | 'Discounted Surplus';
  specialInstructions?: string;
  safetyChecked: boolean;
  isAnimalSuitable: boolean;
  status: DonationStatus;
  trackingId: string;
  assignedVolunteerUid?: string;
  assignedVolunteerName?: string;
  acceptedReceiverUid?: string;
  acceptedReceiverName?: string;
  distanceKm?: number;
  isDemoSample?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrackingEvent {
  id: string;
  donationId: string;
  stage: TrackingStage;
  note: string;
  proofNote?: string;
  actorUid: string;
  actorName: string;
  createdAt?: unknown;
  timestampLabel?: string;
}

export interface FoodRequest {
  id: string;
  donationId: string;
  donorUid: string;
  requesterUid: string;
  requesterDisplay: string;
  isAnonymousRequest: boolean;
  requestedServings: number;
  notes?: string;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Completed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemoSample?: boolean;
}

export interface CommunityFridge {
  id: string;
  name: string;
  locationType: 'College' | 'Hostel' | 'Apartment Complex' | 'NGO Hub' | 'Community Center';
  addressLabel: string;
  lat: number;
  lng: number;
  operatingHours: string;
  temperatureC: number;
  contactLabel?: string;
  managerUid: string;
  updatedAt?: unknown;
  isDemoSample?: boolean;
}

export interface FridgeInventoryItem {
  id: string;
  fridgeId: string;
  itemName: string;
  category: string;
  quantityText: string;
  dietaryType: DietaryType;
  expiresAt: string;
  addedByUid: string;
  status: 'Available' | 'Claimed' | 'Expired';
  createdAt?: unknown;
  isDemoSample?: boolean;
}

export interface EventRescue {
  id: string;
  title: string;
  eventType: 'Wedding' | 'Birthday Party' | 'College Festival' | 'Corporate Event' | 'Community Gathering';
  organizerUid: string;
  organizerName: string;
  eventDate: string;
  expectedAttendance: number;
  estimatedSurplusMeals: number;
  locationLabel: string;
  assignedNgoName?: string;
  assignedVolunteerName?: string;
  status: 'Scheduled' | 'NGO Confirmed' | 'Volunteer Assigned' | 'Completed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemoSample?: boolean;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  type: 'request' | 'accepted' | 'volunteer' | 'urgent' | 'delivery' | 'achievement' | 'verification';
  title: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
  timeLabel?: string;
}

export interface SafetyReport {
  id: string;
  reporterUid: string;
  targetType: 'donation' | 'user' | 'fridge';
  targetId: string;
  reason: string;
  details: string;
  status: 'Open' | 'Resolved' | 'Dismissed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemoSample?: boolean;
}

export interface AnimalShelter {
  id: string;
  name: string;
  animalTypes: string;
  requiredFood: string;
  requiredKg: number;
  locationLabel: string;
  lat?: number;
  lng?: number;
  managerUid: string;
  verified: boolean;
  isDemoSample?: boolean;
}

export interface AIMatchRecommendation {
  receiverId: string;
  receiverName: string;
  receiverType: string;
  matchPercentage: number;
  distanceKm: number;
  requiredQuantityMeals: number;
  allocatedMeals: number;
  availability: string;
  reason: string;
}

export type PageRoute =
  | 'home'
  | 'explore'
  | 'donate'
  | 'map'
  | 'dashboards'
  | 'tracker'
  | 'fridges'
  | 'events'
  | 'animals'
  | 'passport'
  | 'whatsapp';
