/**
 * India DGCA Digital Sky–aligned Airspace Zone Evaluator.
 *
 * NOTE: This utility provides advisory zone classification and checklist guidance
 * aligned with DGCA Drone Rules (Green / Yellow / Red zones).
 * AeroRent facilitates permission workflows and never independently grants flight approvals.
 */

const RESTRICTED_AIRSPACE_ANCHORS = [
  // Red zones (immediate airport runway / defense / sensitive high-security zones)
  { name: 'IGI Airport & Central Delhi Red Zone', city: 'Delhi', lat: 28.5562, lng: 77.1, radiusKm: 5, zoneType: 'red' },
  { name: 'Parliament / Rashtrapati Bhavan No-Fly Zone', city: 'New Delhi', lat: 28.6172, lng: 77.2082, radiusKm: 5, zoneType: 'red' },
  { name: 'CSMIA Mumbai Airport Red Zone', city: 'Mumbai', lat: 19.0896, lng: 72.8656, radiusKm: 5, zoneType: 'red' },
  { name: 'Kempegowda Intl Airport Red Zone', city: 'Bengaluru', lat: 13.1986, lng: 77.7066, radiusKm: 5, zoneType: 'red' },
  { name: 'Jaipur International Airport Red Zone', city: 'Jaipur', lat: 26.8242, lng: 75.8122, radiusKm: 5, zoneType: 'red' },
  { name: 'HAL Aerospace & Defense Perimeter', city: 'Bengaluru', lat: 12.95, lng: 77.6682, radiusKm: 4, zoneType: 'red' },

  // Yellow zones (5-12 km airport outer perimeter / urban controlled airspace)
  { name: 'Delhi NCR Controlled Perimeter (Yellow)', city: 'Delhi', lat: 28.5562, lng: 77.1, radiusKm: 14, zoneType: 'yellow' },
  { name: 'Mumbai Controlled Airspace Perimeter (Yellow)', city: 'Mumbai', lat: 19.0896, lng: 72.8656, radiusKm: 14, zoneType: 'yellow' },
  { name: 'Bengaluru Airport Perimeter (Yellow)', city: 'Bengaluru', lat: 13.1986, lng: 77.7066, radiusKm: 14, zoneType: 'yellow' },
  { name: 'Hyderabad RGIA Perimeter (Yellow)', city: 'Hyderabad', lat: 17.2403, lng: 78.4294, radiusKm: 12, zoneType: 'yellow' },
  { name: 'Pune Lohegaon Airbase Controlled Zone (Yellow)', city: 'Pune', lat: 18.5821, lng: 73.9197, radiusKm: 12, zoneType: 'yellow' },
  { name: 'Udaipur Heritage & Airport Controlled Zone (Yellow)', city: 'Udaipur', lat: 24.6177, lng: 73.8961, radiusKm: 14, zoneType: 'yellow' },
];

const RED_KEYWORDS = [
  'airport',
  'runway',
  'parliament',
  'cantonment',
  'airbase',
  'military',
  'border',
  'nuclear',
  'secretariat',
  'rajpath',
];

const YELLOW_KEYWORDS = [
  'heritage',
  'fort',
  'palace',
  'stadium',
  'downtown',
  'bandra',
  'juhu',
  'andheri',
  'connaught',
  'whitefield',
  'city center',
  'metro',
  'temple',
  'wedding venue',
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getRequiredDocuments(zoneType, useCase) {
  const baseDocs = ['Drone UIN Certificate', 'Government Photo ID (Aadhaar/PAN)'];

  if (zoneType === 'green') {
    if (useCase === 'Wedding Photography' || useCase === 'Film Production') {
      return [...baseDocs, 'Venue / Event Owner Written Consent'];
    }
    if (useCase === 'Land Surveying' || useCase === 'Industrial Inspection') {
      return [...baseDocs, 'Remote Pilot Certificate (RPC)', 'Site Authorization Letter'];
    }
    if (useCase === 'Search & Rescue') {
      return [...baseDocs, 'Emergency / NGO / Authority Dispatch Letter'];
    }
    return baseDocs;
  }

  if (zoneType === 'yellow') {
    return [
      ...baseDocs,
      'Remote Pilot Certificate (RPC)',
      'Digital Sky ATC Clearance Request',
      'Local Police / District Magistrate NOC',
      useCase === 'Wedding Photography'
        ? 'Event Venue & Crowd Safety Plan'
        : 'Mission Flight Plan & Altitude Log (KML/Coordinates)',
    ];
  }

  // Red zone
  return [
    ...baseDocs,
    'Remote Pilot Certificate (RPC)',
    'Central Government / Ministry / DGCA Special Authorization',
    'Airport Operator / Defense Authority NOC',
    'Detailed Safety & Telemetry Emergency Plan',
  ];
}

export function evaluateAirspaceZone({ city = '', address = '', lat, lng, useCase = 'Wedding Photography' }) {
  const combinedText = `${city} ${address}`.toLowerCase();
  let zoneType = 'green';
  let matchedAnchor = null;

  const parsedLat = lat !== undefined && lat !== '' && !Number.isNaN(Number(lat)) ? Number(lat) : null;
  const parsedLng = lng !== undefined && lng !== '' && !Number.isNaN(Number(lng)) ? Number(lng) : null;

  if (parsedLat !== null && parsedLng !== null) {
    for (const anchor of RESTRICTED_AIRSPACE_ANCHORS) {
      const dist = haversineKm(parsedLat, parsedLng, anchor.lat, anchor.lng);
      if (dist <= anchor.radiusKm) {
        if (anchor.zoneType === 'red') {
          zoneType = 'red';
          matchedAnchor = `${anchor.name} (${dist.toFixed(1)} km away)`;
          break;
        }
        if (anchor.zoneType === 'yellow' && zoneType !== 'red') {
          zoneType = 'yellow';
          matchedAnchor = `${anchor.name} (${dist.toFixed(1)} km away)`;
        }
      }
    }
  }

  if (zoneType === 'green') {
    if (RED_KEYWORDS.some((kw) => combinedText.includes(kw))) {
      zoneType = 'red';
      matchedAnchor = 'Sensitive / Restricted Infrastructure Keyword Match';
    } else if (YELLOW_KEYWORDS.some((kw) => combinedText.includes(kw))) {
      zoneType = 'yellow';
      matchedAnchor = 'Controlled Urban / Heritage / High-Density Venue Perimeter';
    }
  }

  const advisories = {
    green:
      'Green Zone (Up to 400 ft / 120 m AGL): Standard Digital Sky self-registration and valid UIN apply. Venue/property owner consent is still recommended.',
    yellow:
      'Yellow Zone (Controlled Airspace): Prior permission from the concerned Air Traffic Control (ATC) authority via DGCA Digital Sky and local NOC are required before takeoff. AeroRent can assist with filing your documentation.',
    red:
      'Red Zone (No-Drone Zone): Operations are strictly prohibited without prior permission from the Central Government / DGCA and relevant security authorities. AeroRent cannot guarantee approval.',
  };

  return {
    zoneType,
    matchedAnchor: matchedAnchor || 'Open Green Airspace Corridor',
    advisory: advisories[zoneType],
    assistanceAvailable: zoneType !== 'red',
    permissionRequired: zoneType !== 'green',
    suggestedPermissionFee: zoneType === 'yellow' ? 799 : zoneType === 'red' ? 1499 : 0,
    requiredDocuments: getRequiredDocuments(zoneType, useCase),
    disclaimer:
      'Advisory check aligned with DGCA Digital Sky rules. AeroRent facilitates documentation and permission requests; final flight authorization rests solely with competent aviation and local authorities.',
    digitalSkyPortal: 'https://digitalsky.dgca.gov.in/',
  };
}
