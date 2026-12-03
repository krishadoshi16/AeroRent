import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Drone from '../models/Drone.js';
import Booking from '../models/Booking.js';
import PermissionRequest from '../models/PermissionRequest.js';
import Dispute from '../models/Dispute.js';

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Drone.deleteMany({}),
    Booking.deleteMany({}),
    PermissionRequest.deleteMany({}),
    Dispute.deleteMany({}),
  ]);

  const [admin, owner1, owner2, customer1] = await User.create([
    {
      name: 'Aarav Mehta (Admin)',
      email: 'admin@aerorent.in',
      password: 'Password123!',
      role: 'admin',
      phone: '+91 98200 11000',
      city: 'Mumbai',
      kycStatus: 'verified',
      idDocumentRef: 'GOV-ADMIN-001',
    },
    {
      name: 'Vikramaditya Rao',
      email: 'owner@aerorent.in',
      password: 'Password123!',
      role: 'owner',
      phone: '+91 98450 22334',
      city: 'Bengaluru',
      kycStatus: 'verified',
      rpcNumber: 'RPC-DGCA-2026-4412',
      idDocumentRef: 'AADHAAR-VERIFIED-8821',
    },
    {
      name: 'Riya Kapoor',
      email: 'riya.skyfleet@aerorent.in',
      password: 'Password123!',
      role: 'owner',
      phone: '+91 98111 77889',
      city: 'Udaipur',
      kycStatus: 'verified',
      rpcNumber: 'RPC-DGCA-2026-7903',
      idDocumentRef: 'PAN-VERIFIED-3310',
    },
    {
      name: 'Kabir Sharma',
      email: 'customer@aerorent.in',
      password: 'Password123!',
      role: 'customer',
      phone: '+91 97654 32109',
      city: 'Udaipur',
      kycStatus: 'verified',
      rpcNumber: 'RPC-DGCA-2026-9910',
      idDocumentRef: 'AADHAAR-VERIFIED-5519',
    },
  ]);

  const drones = await Drone.create([
    {
      owner: owner2._id,
      title: 'DJI Mavic 3 Pro Cine — Royal Wedding & Cinema Kit',
      brand: 'DJI',
      model: 'Mavic 3 Pro Cine',
      uinNumber: 'UA-2026-IN-88412A',
      weightClass: 'Micro (250g-2kg)',
      useCases: ['Wedding Photography', 'Film Production'],
      description:
        'Triple-camera Hasselblad cinema drone with Apple ProRes support, 3 flight batteries, ND filter pack, and RC Pro controller. Ideal for destination weddings and commercial shoots.',
      specs: {
        camera: '4/3 CMOS Hasselblad 5.1K 50fps + Dual Tele',
        flightTimeMins: 43,
        maxRangeKm: 15,
        windResistanceKmh: 43,
        hasThermal: false,
        hasRtk: false,
        payloadKg: 0,
      },
      pricing: {
        hourlyRate: 1200,
        dailyRate: 4800,
        weeklyRate: 26000,
        securityDeposit: 15000,
      },
      city: 'Udaipur',
      state: 'Rajasthan',
      usageConditions: 'Venue NOC required for crowded events. Return with charged batteries.',
      images: ['/drones/cinema.svg'],
      verificationStatus: 'approved',
      featured: true,
      ratingAvg: 4.9,
      ratingCount: 14,
    },
    {
      owner: owner1._id,
      title: 'DJI Matrice 350 RTK — Precision LiDAR & Survey Unit',
      brand: 'DJI',
      model: 'Matrice 350 RTK',
      uinNumber: 'UA-2026-IN-30921M',
      weightClass: 'Small (2kg-25kg)',
      useCases: ['Land Surveying', 'Industrial Inspection'],
      description:
        'Enterprise RTK mapping and inspection platform with centimeter-level positioning, IP55 weather sealing, and dual-battery redundancy for infrastructure and construction surveys.',
      specs: {
        camera: 'Zenmuse P1 45MP Photogrammetry / H20T Ready',
        flightTimeMins: 55,
        maxRangeKm: 20,
        windResistanceKmh: 43,
        hasThermal: true,
        hasRtk: true,
        payloadKg: 2.7,
      },
      pricing: {
        hourlyRate: 2800,
        dailyRate: 12500,
        weeklyRate: 68000,
        securityDeposit: 45000,
      },
      city: 'Bengaluru',
      state: 'Karnataka',
      usageConditions: 'Mandatory RPC holder only. Pre-flight RTK calibration log required.',
      images: ['/drones/survey.svg'],
      verificationStatus: 'approved',
      featured: true,
      ratingAvg: 4.8,
      ratingCount: 9,
    },
    {
      owner: owner1._id,
      title: 'Autel EVO II Dual 640T — Thermal Search & Rescue',
      brand: 'Autel Robotics',
      model: 'EVO II Dual 640T V3',
      uinNumber: 'UA-2026-IN-55109R',
      weightClass: 'Micro (250g-2kg)',
      useCases: ['Search & Rescue', 'Industrial Inspection'],
      description:
        'High-resolution 640x512 radiometric thermal + 50MP visual sensor with spotlight/loudspeaker attachment for night search missions, disaster response, and solar panel hotspot audits.',
      specs: {
        camera: '640x512 Thermal + 8K Visual Sensor',
        flightTimeMins: 38,
        maxRangeKm: 15,
        windResistanceKmh: 45,
        hasThermal: true,
        hasRtk: false,
        payloadKg: 0.4,
      },
      pricing: {
        hourlyRate: 2000,
        dailyRate: 8500,
        weeklyRate: 46000,
        securityDeposit: 25000,
      },
      city: 'Pune',
      state: 'Maharashtra',
      usageConditions: 'Priority support for emergency/rescue dispatches. Valid ID & mission brief.',
      images: ['/drones/rescue.svg'],
      verificationStatus: 'approved',
      featured: true,
      ratingAvg: 5.0,
      ratingCount: 6,
    },
    {
      owner: owner1._id,
      title: 'DJI Agras T40 — Precision Agriculture Sprayer',
      brand: 'DJI',
      model: 'Agras T40',
      uinNumber: 'UA-2026-IN-77401G',
      weightClass: 'Medium (25kg-150kg)',
      useCases: ['Agriculture', 'Land Surveying'],
      description:
        '40L agricultural spraying and 50kg spreading coaxial twin-rotor drone with active phased array radar and multispectral field mapping capability.',
      specs: {
        camera: 'FPV + Multispectral Crop Mapping',
        flightTimeMins: 22,
        maxRangeKm: 7,
        windResistanceKmh: 36,
        hasThermal: false,
        hasRtk: true,
        payloadKg: 40,
      },
      pricing: {
        hourlyRate: 2400,
        dailyRate: 9500,
        weeklyRate: 52000,
        securityDeposit: 35000,
      },
      city: 'Hyderabad',
      state: 'Telangana',
      usageConditions: 'Must flush tank cleanly with fresh water before return.',
      images: ['/drones/agri.svg'],
      verificationStatus: 'approved',
      featured: false,
      ratingAvg: 4.7,
      ratingCount: 11,
    },
    {
      owner: owner2._id,
      title: 'DJI Inspire 3 — Full-Frame 8K Cinema Rig',
      brand: 'DJI',
      model: 'Inspire 3 X9-8K Air',
      uinNumber: 'UA-2026-IN-99204F',
      weightClass: 'Small (2kg-25kg)',
      useCases: ['Film Production', 'Wedding Photography'],
      description:
        'Dual-operator CinemaDNG & ProRes RAW 8K full-frame aerial cinematography platform with 360-degree pan and retractable carbon landing gear.',
      specs: {
        camera: 'Zenmuse X9-8K Full-Frame 8K/75fps',
        flightTimeMins: 28,
        maxRangeKm: 15,
        windResistanceKmh: 50,
        hasThermal: false,
        hasRtk: true,
        payloadKg: 0.8,
      },
      pricing: {
        hourlyRate: 4500,
        dailyRate: 18500,
        weeklyRate: 98000,
        securityDeposit: 60000,
      },
      city: 'Mumbai',
      state: 'Maharashtra',
      usageConditions: 'Requires certified RPC pilot and production insurance certificate.',
      images: ['/drones/cinema.svg'],
      verificationStatus: 'approved',
      featured: true,
      ratingAvg: 4.9,
      ratingCount: 5,
    },
  ]);

  const start = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const end = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const sampleBooking = await Booking.create({
    drone: drones[0]._id,
    customer: customer1._id,
    owner: owner2._id,
    startDate: start,
    endDate: end,
    durationType: 'daily',
    intendedUseCase: 'Wedding Photography',
    operatingLocation: {
      city: 'Udaipur',
      address: 'City Palace Heritage Courtyard, Udaipur',
      lat: 24.5764,
      lng: 73.6835,
      zoneType: 'yellow',
    },
    permissionAssistanceRequested: true,
    pricing: {
      days: 3,
      rentalAmount: 14400,
      permissionFee: 799,
      securityDeposit: 15000,
      platformCommission: 1440,
      ownerPayout: 12960,
      totalPaid: 30199,
    },
    paymentStatus: 'paid_escrow',
    depositStatus: 'held',
    status: 'approved',
  });

  const samplePerm = await PermissionRequest.create({
    booking: sampleBooking._id,
    customer: customer1._id,
    drone: drones[0]._id,
    useCase: 'Wedding Photography',
    operatingLocation: {
      city: 'Udaipur',
      address: 'City Palace Heritage Courtyard, Udaipur',
      lat: 24.5764,
      lng: 73.6835,
    },
    zoneType: 'yellow',
    zoneAdvisory:
      'Yellow Zone (Controlled Airspace): Prior permission from ATC via DGCA Digital Sky and local heritage/district NOC are required.',
    requiredDocuments: [
      'Drone UIN Certificate',
      'Government Photo ID (Aadhaar/PAN)',
      'Remote Pilot Certificate (RPC)',
      'Digital Sky ATC Clearance Request',
      'Local Police / District Magistrate NOC',
      'Event Venue & Crowd Safety Plan',
    ],
    submittedDocuments: [
      {
        name: 'Kabir_RPC_2026.pdf',
        docType: 'Remote Pilot Certificate (RPC)',
        fileUrl: 'https://aerorent.in/docs/sample-rpc.pdf',
      },
      {
        name: 'Udaipur_Venue_NOC.pdf',
        docType: 'Event Venue & Crowd Safety Plan',
        fileUrl: 'https://aerorent.in/docs/venue-noc.pdf',
      },
    ],
    assistanceRequested: true,
    status: 'under_review',
    adminNotes: 'Forwarded ATC clearance packet to Udaipur Dabok ATC desk.',
  });

  sampleBooking.permissionRequest = samplePerm._id;
  await sampleBooking.save();

  // Sample completed-return disputed booking for admin review showcase
  const pastStart = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  const pastEnd = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);

  const disputedBooking = await Booking.create({
    drone: drones[2]._id,
    customer: customer1._id,
    owner: owner1._id,
    startDate: pastStart,
    endDate: pastEnd,
    durationType: 'daily',
    intendedUseCase: 'Search & Rescue',
    operatingLocation: {
      city: 'Pune',
      address: 'Mulshi Valley Trail, Pune',
      zoneType: 'green',
    },
    permissionAssistanceRequested: false,
    pricing: {
      days: 3,
      rentalAmount: 25500,
      permissionFee: 0,
      securityDeposit: 25000,
      platformCommission: 2550,
      ownerPayout: 22950,
      totalPaid: 50500,
    },
    paymentStatus: 'paid_escrow',
    depositStatus: 'held',
    status: 'disputed',
    handoverInspection: {
      completed: true,
      conditionSummary: 'excellent',
      notes: 'All 4 propellers and thermal gimbal verified intact prior to dispatch.',
      recordedBy: owner1._id,
      recordedAt: pastStart,
    },
    returnInspection: {
      completed: true,
      conditionSummary: 'damaged',
      checklist: {
        airframeIntact: true,
        propellersIntact: false,
        gimbalCameraWorking: true,
        batteryHealthy: true,
        controllerLinked: true,
      },
      notes: 'Two front carbon propellers chipped on brush landing.',
      recordedBy: owner1._id,
      recordedAt: pastEnd,
    },
  });

  await Dispute.create({
    booking: disputedBooking._id,
    drone: drones[2]._id,
    reportedBy: owner1._id,
    againstUser: customer1._id,
    reason: 'Damaged Carbon Propellers on Return',
    damageDescription:
      'Front left and right low-noise propellers suffered edge cracks during landing in rocky terrain. Replacement pair invoice attached.',
    evidencePhotos: ['/drones/rescue.svg'],
    claimedDeductionAmount: 4200,
    status: 'open',
  });

  console.log('AeroRent seed completed successfully!');
  console.log('Demo Accounts (password: Password123!):');
  console.log(`  Admin:    ${admin.email}`);
  console.log(`  Owner:    ${owner1.email}`);
  console.log(`  Customer: ${customer1.email}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
