# AeroRent — Drone Rental, Compliance & Escrow Marketplace (MERN)

**AeroRent** is a full-stack **MERN** (MongoDB, Express, React, Node.js) marketplace connecting verified drone owners with renters across India for wedding shoots, search & rescue, land surveying, agriculture, film production, and industrial inspection.

## Features Implemented
- **Drone Owner Module (`/dashboard/owner`):** List drones with UIN, specs, hourly/daily/weekly pricing, security deposit, approve/reject bookings, record handover/return inspections, and file damage claims.
- **Customer / Buyer Module (`/`, `/drones/:id`, `/dashboard/customer`):** Search and filter drones by use case, city, and availability dates; book with automatic conflict prevention; view transparent escrow breakdown; upload permission docs; log inspections; and review drones.
- **Permission & Airspace Compliance Engine (`/compliance`):** India DGCA Digital Sky–aligned Green / Yellow / Red zone evaluation based on coordinates or location keywords, mission-specific required documents checklist, and permission assistance workflow tracking.
- **Escrow Deposit & Dispute Resolution (`/dashboard/admin`):** Refundable security deposit holds, pre/post condition checklists, damage dispute filing, and admin settlement (full refund, partial deduction, or forfeit).
- **Admin Control Tower (`/dashboard/admin`):** GMV, commission, and held-deposit KPIs, user KYC verification, drone UIN approval, permission queue review, and dispute adjudication.

## Prerequisites
- Node.js v18+ (tested with v22.18.0)
- MongoDB running locally on `127.0.0.1:27017` (or configure `MONGO_URI` in `server/.env`)

## Quick Start
1. Install dependencies:
   ```bash
   npm run install:all
   ```
2. Ensure MongoDB is running, then seed sample Indian drones, users, bookings, and disputes:
   ```bash
   npm run seed
   ```
3. Start backend & frontend in separate terminals:
   ```bash
   npm run dev:server
   npm run dev:client
   ```
4. Open `http://localhost:5173`.

## Demo Credentials (Password: `Password123!`)
- **Customer:** `customer@aerorent.in`
- **Owner:** `owner@aerorent.in`
- **Admin:** `admin@aerorent.in`
