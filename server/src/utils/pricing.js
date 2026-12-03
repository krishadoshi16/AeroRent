const PLATFORM_COMMISSION_RATE = 0.1; // 10% marketplace booking commission

export function calculateRentalPricing({ drone, startDate, endDate, zoneType, permissionAssistanceRequested }) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw new Error('Invalid rental date range');
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const days = Math.max(1, Math.ceil((end - start) / msPerDay) + 1);

  let rentalAmount = 0;
  let durationType = 'daily';
  if (days >= 7 && drone.pricing.weeklyRate) {
    durationType = 'weekly';
    const fullWeeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    rentalAmount = fullWeeks * drone.pricing.weeklyRate + remainingDays * drone.pricing.dailyRate;
  } else {
    rentalAmount = days * drone.pricing.dailyRate;
  }

  const permissionFee = permissionAssistanceRequested
    ? zoneType === 'red'
      ? 1499
      : zoneType === 'yellow'
        ? 799
        : 299
    : 0;

  const platformCommission = Math.round(rentalAmount * PLATFORM_COMMISSION_RATE);
  const ownerPayout = rentalAmount - platformCommission;
  const securityDeposit = drone.pricing.securityDeposit;
  const totalPaid = rentalAmount + permissionFee + securityDeposit;

  return {
    days,
    durationType,
    rentalAmount,
    permissionFee,
    securityDeposit,
    platformCommission,
    ownerPayout,
    totalPaid,
  };
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return new Date(aStart) <= new Date(bEnd) && new Date(bStart) <= new Date(aEnd);
}
