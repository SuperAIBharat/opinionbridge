/**
 * Synthetic provider directory and diagnostic services data.
 * All providers are clearly labeled with [DEMO] and are synthetic.
 * Does not contain real phone numbers, real clinics, or live prices.
 */

export type DiagnosticServiceType =
  | 'Exercise Treadmill Stress Echocardiogram'
  | 'Coronary CT Angiography (CCTA)'
  | 'Transthoracic Echocardiogram (TTE)'
  | 'Holter Monitor (24h/48h)'
  | 'Comprehensive Metabolic Panel (CMP)'
  | 'Lipid Panel'
  | 'Chest X-Ray (1-2 views)';

export type RequestStatus =
  | 'draft'
  | 'submitted'
  | 'awaiting_provider'
  | 'accepted'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'declined';

export interface SyntheticProvider {
  id: string;
  name: string; // Has [DEMO] label
  town: string;
  postalCode: string;
  region: string;
  coordinates: { lat: number; lng: number }; // For straight-line distance calculations
  servicesOffered: Array<{
    service: DiagnosticServiceType;
    priceCurrency: string;
    estimatedCost: number;
    inclusions: string;
    exclusions: string;
    priceFreshnessTimestamp: number;
    verifiedInstructions: string; // Attributed, provider-supplied instructions (not generated)
  }>;
  operatingHours: string;
  languagesSupported: string[];
  wheelchairAccessible: boolean;
  homeSampleCollection: boolean;
  privateFacilitiesReported?: boolean;
  femaleStaffReported?: boolean;
  source: string;
  verificationStatus: 'verified_demo_facility' | 'community_partner_demo';
  lastUpdatedTimestamp: number;
  contactNotes: string;
}

export interface DiagnosticServiceRequest {
  id: string;
  patientId: string; // uid or anonymous demo id
  patientSyntheticName: string;
  providerId: string;
  providerName: string;
  serviceRequested: DiagnosticServiceType;
  referringClinicianName: string; // e.g. "Dr. Eleanor Vance, MD" (already requested by doctor)
  prescriptionDate: string;
  status: RequestStatus;
  preferredDate: string;
  proposedTimeSlot?: string;
  confirmedTimeSlot?: string;
  providerNotes?: string;
  cancellationReason?: string;
  createdAt: number;
  updatedAt: number;
  operationalCompletedAt?: number;
}

export interface CaregiverChecklistItem {
  id: string;
  task: string;
  category: 'prep' | 'privacy' | 'logistics' | 'records';
  description: string;
}

export const CAREGIVER_COORDINATION_CHECKLIST: CaregiverChecklistItem[] = [
  {
    id: 'chk-order',
    task: 'Confirm clinician ordering slip & referral requirements',
    category: 'records',
    description: 'Ensure the signed paper referral or electronic lab slip is in-hand before scheduling.',
  },
  {
    id: 'chk-prep',
    task: 'Review clinic prep & fasting instructions',
    category: 'prep',
    description: 'Verify if 8-12 hour fasting or withholding specific medications is required by the ordering physician.',
  },
  {
    id: 'chk-privacy',
    task: 'Ask about privacy & companion accommodations',
    category: 'privacy',
    description: 'Confirm private changing facilities and whether a family caregiver may accompany into the prep room.',
  },
  {
    id: 'chk-transit',
    task: 'Plan travel route & parking accessibility',
    category: 'logistics',
    description: 'Verify straight-line vs. road travel distance, wheelchair ramp access, and patient arrival drop-off zone.',
  },
  {
    id: 'chk-id',
    task: 'Assemble photo ID and emergency contact card',
    category: 'records',
    description: 'Bring patient photo identification and the ordering clinician\'s contact phone number.',
  },
];

export const SYNTHETIC_PROVIDERS: SyntheticProvider[] = [
  {
    id: 'prov-demo-01',
    name: 'Oak Valley Community Health Lab [DEMO]',
    town: 'Oak Valley',
    postalCode: '95460',
    region: 'Northern County',
    coordinates: { lat: 38.98, lng: -123.45 },
    source: 'State Rural Health Demonstration Registry',
    privateFacilitiesReported: true,
    femaleStaffReported: true,
    servicesOffered: [
      {
        service: 'Transthoracic Echocardiogram (TTE)',
        priceCurrency: 'USD',
        estimatedCost: 320,
        inclusions: 'Scan acquisition, digital images, standard report archive',
        exclusions: 'Outside radiologist over-read fee if requested by external specialist',
        priceFreshnessTimestamp: Date.now() - 86400000 * 5,
        verifiedInstructions:
          'Provider-supplied instructions: Wear loose two-piece clothing. No specialized dietary restriction required for standard TTE.',
      },
      {
        service: 'Comprehensive Metabolic Panel (CMP)',
        priceCurrency: 'USD',
        estimatedCost: 45,
        inclusions: 'Phlebotomy draw, chemistry panel processing, printed copy',
        exclusions: 'Additional add-on metabolic assays',
        priceFreshnessTimestamp: Date.now() - 86400000 * 3,
        verifiedInstructions:
          'Provider-supplied instructions: Check with your ordering physician regarding their specific fasting recommendation (typically 8-12 hours if requested by doctor). Drink plenty of water.',
      },
      {
        service: 'Holter Monitor (24h/48h)',
        priceCurrency: 'USD',
        estimatedCost: 190,
        inclusions: 'Device application, 24-hour recording, diary booklet, raw data readout',
        exclusions: 'Extended 7-day or 14-day patch monitoring',
        priceFreshnessTimestamp: Date.now() - 86400000 * 7,
        verifiedInstructions:
          'Provider-supplied instructions: Bathe prior to appointment. Do not submerge the monitor in water while worn.',
      },
    ],
    operatingHours: 'Mon-Fri: 7:30 AM - 4:00 PM, Sat: 8:00 AM - 12:00 PM',
    languagesSupported: ['English', 'Spanish'],
    wheelchairAccessible: true,
    homeSampleCollection: true,
    verificationStatus: 'verified_demo_facility',
    lastUpdatedTimestamp: Date.now() - 86400000 * 2,
    contactNotes: 'Appointment required for imaging; walk-ins accepted for routine blood draws.',
  },
  {
    id: 'prov-demo-02',
    name: 'Pine Ridge Regional Diagnostic Imaging [DEMO]',
    town: 'Pine Ridge',
    postalCode: '95468',
    region: 'Mountain District',
    coordinates: { lat: 39.12, lng: -123.68 },
    source: 'Regional Imaging Collaborative [Synthetic]',
    privateFacilitiesReported: true,
    femaleStaffReported: false, // Explicitly reported false
    servicesOffered: [
      {
        service: 'Coronary CT Angiography (CCTA)',
        priceCurrency: 'USD',
        estimatedCost: 780,
        inclusions: 'Multi-slice CCTA acquisition, IV non-ionic contrast administration, 3D reconstruction',
        exclusions: 'Cardiac calcium scoring when billed as independent separate study',
        priceFreshnessTimestamp: Date.now() - 86400000 * 2,
        verifiedInstructions:
          'Provider-supplied instructions: Avoid caffeine and stimulant products for 12 hours prior to scan per cardiology imaging protocol. Bring recent serum creatinine lab results if older than 60 days.',
      },
      {
        service: 'Exercise Treadmill Stress Echocardiogram',
        priceCurrency: 'USD',
        estimatedCost: 490,
        inclusions: 'Resting echo, Bruce protocol treadmill exercise, immediate post-exercise echo, ECG monitoring',
        exclusions: 'Pharmacological (Dobutamine) stress agent administration',
        priceFreshnessTimestamp: Date.now() - 86400000 * 4,
        verifiedInstructions:
          'Provider-supplied instructions: Wear comfortable walking/running shoes. Do not consume a heavy meal within 2 hours prior to testing. Continue or withhold beta-blockers only as specifically directed in writing by your ordering physician.',
      },
      {
        service: 'Chest X-Ray (1-2 views)',
        priceCurrency: 'USD',
        estimatedCost: 85,
        inclusions: 'PA and lateral views, digital disc export',
        exclusions: 'Repeat views if body habitus requires specialized decubitus imaging',
        priceFreshnessTimestamp: Date.now() - 86400000 * 10,
        verifiedInstructions:
          'Provider-supplied instructions: Wear clothing without metal snaps or zippers. Remove necklaces prior to imaging.',
      },
    ],
    operatingHours: 'Mon-Fri: 8:00 AM - 5:30 PM',
    languagesSupported: ['English'],
    wheelchairAccessible: true,
    homeSampleCollection: false,
    verificationStatus: 'verified_demo_facility',
    lastUpdatedTimestamp: Date.now() - 86400000 * 1,
    contactNotes: 'Prior physician order / referral slip required before scheduling.',
  },
  {
    id: 'prov-demo-03',
    name: 'Highland County Mobile Diagnostic Service [DEMO]',
    town: 'Highland',
    postalCode: '95472',
    region: 'Southern Rural Corridor',
    coordinates: { lat: 38.82, lng: -123.21 },
    source: 'County Mobile Health Outreach [Synthetic]',
    privateFacilitiesReported: undefined, // Missing attribute -> MUST render as "Not reported"
    femaleStaffReported: true,
    servicesOffered: [
      {
        service: 'Comprehensive Metabolic Panel (CMP)',
        priceCurrency: 'USD',
        estimatedCost: 60,
        inclusions: 'Mobile van arrival, sterile venipuncture, cold-chain courier to central lab',
        exclusions: 'Same-day urgent stat turnaround fee',
        priceFreshnessTimestamp: Date.now() - 86400000 * 1,
        verifiedInstructions:
          'Provider-supplied instructions: Ensure a warm, well-lit area is accessible for the phlebotomy technician. Have photo ID and ordering slip ready.',
      },
      {
        service: 'Lipid Panel',
        priceCurrency: 'USD',
        estimatedCost: 50,
        inclusions: 'Total cholesterol, HDL, LDL, triglycerides calculation',
        exclusions: 'Apolipoprotein B or Lipoprotein(a) advanced lipid subfraction testing',
        priceFreshnessTimestamp: Date.now() - 86400000 * 1,
        verifiedInstructions:
          'Provider-supplied instructions: Follow your physician’s exact fasting guidelines if ordered fasting. Water is permitted.',
      },
      {
        service: 'Holter Monitor (24h/48h)',
        priceCurrency: 'USD',
        estimatedCost: 210,
        inclusions: 'Mobile home drop-off and hook-up, postage-paid return mailer',
        exclusions: 'Loss or physical damage to recording unit',
        priceFreshnessTimestamp: Date.now() - 86400000 * 3,
        verifiedInstructions:
          'Provider-supplied instructions: Technician will apply skin sensors. Keep sensor contact dry during testing period.',
      },
    ],
    operatingHours: 'Mon-Sat: 7:00 AM - 2:00 PM (Mobile Routes)',
    languagesSupported: ['English', 'Spanish', 'Tagalog'],
    wheelchairAccessible: true,
    homeSampleCollection: true,
    verificationStatus: 'community_partner_demo',
    lastUpdatedTimestamp: Date.now() - 86400000 * 3,
    contactNotes: 'Serves homebound patients and rural community health clinics within a 25-mile radius.',
  },
];

/**
 * Calculates straight-line distance in miles between two latitude/longitude coordinates (Haversine formula).
 * Explicitly labeled as straight-line distance, not routed road travel distance.
 */
export function calculateStraightLineDistanceMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3958.8; // Radius of the Earth in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10;
}

/**
 * Attribute rendering helper:
 * In accordance with Section 6, any missing provider attribute is rendered
 * explicitly as "Not reported" — NEVER "Not available".
 */
export function renderReportedAttribute(value: boolean | undefined | null): string {
  if (value === undefined || value === null) {
    return 'Not reported';
  }
  return value ? 'Reported Available' : 'Reported Unavailable';
}
