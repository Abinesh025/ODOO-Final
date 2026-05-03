const Booking = require('../models/Booking');
const SlotHold = require('../models/SlotHold');
const { generateSlots } = require('./generateSlots');

const calculateAvailability = async (
  service,
  dateStr,
  excludeBookingId = null,
  selectedProviderId = null,
  selectedResourceId = null,
  excludeHoldId = null
) => {
  const allSlots = generateSlots(service, dateStr);
  if (!allSlots.length) return [];

  const targetDate = new Date(dateStr);
  // Normalize date to start of day for accurate comparison if needed
  targetDate.setHours(0, 0, 0, 0);

  // Fetch existing bookings for this date (non-cancelled) across all services
  const query = {
    date: targetDate,
    status: { $nin: ['cancelled', 'rejected'] },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const allBookingsOnDate = await Booking.find(query);

  // Fetch active holds for this date
  const holdQuery = {
    date: targetDate,
    status: 'hold',
  };
  if (excludeHoldId) {
    holdQuery._id = { $ne: excludeHoldId };
  }

  const allHoldsOnDate = await SlotHold.find(holdQuery);

  const availableSlots = [];

  for (const slot of allSlots) {
    const sStart = slot.startTimeNum;
    const sEnd = slot.endTimeNum;

    let status = 'available';
    let slotIsAvailable = false;
    let spotsLeft = 0;
    const capacityLimit = service.maxBookingsPerSlot || service.capacity || 1;

    // Check overlaps
    const overlappingBookings = allBookingsOnDate.filter((b) => b.startTime < sEnd && b.endTime > sStart);
    const overlappingHolds = allHoldsOnDate.filter((h) => h.startTime < sEnd && h.endTime > sStart);
    
    const sameServiceOccupied = [...overlappingBookings, ...overlappingHolds].filter(
      (item) => (item.service || item.serviceId).toString() === service._id.toString()
    );
    const serviceOccupiedCapacity = sameServiceOccupied.reduce((sum, item) => sum + (item.capacity || 1), 0);

    if (serviceOccupiedCapacity >= capacityLimit) {
      status = 'booked';
    } else {
      // Logic for providers/resources
      if (service.appointmentMode === 'individual') {
        const pId = selectedProviderId || (service.providers?.[0]?.toString()) || service.organiser.toString();
        const occupied = [...overlappingBookings, ...overlappingHolds].some(item => (item.provider?.toString() === pId || item.providerId?.toString() === pId));
        if (occupied) {
          status = overlappingHolds.length > 0 ? 'held' : 'booked';
        } else {
          slotIsAvailable = true;
          slot.providerId = pId;
        }
      } else if (service.appointmentMode === 'team') {
        const providersList = selectedProviderId 
          ? [selectedProviderId] 
          : (service.providers?.length > 0 ? service.providers : [service.organiser]);
        const activeProviders = providersList.filter(p => p && (typeof p === 'string' ? true : p.isActive !== false));
        const availableProvider = activeProviders.find(p => {
          const pId = (p._id || p).toString();
          return ![...overlappingBookings, ...overlappingHolds].some(item => (item.provider?.toString() === pId || item.providerId?.toString() === pId));
        });
        if (availableProvider) {
          slotIsAvailable = true;
          slot.providerId = availableProvider.toString();
        } else {
          status = overlappingHolds.length > 0 ? 'held' : 'booked';
        }
      } else if (service.appointmentMode === 'resource') {
        const resources = service.resources || [];
        const resToCheck = selectedResourceId ? [selectedResourceId] : resources;
        const availableResource = resToCheck.find(r => {
          const rId = r.toString();
          return ![...overlappingBookings, ...overlappingHolds].some(item => (item.resource?.toString() === rId || item.resourceId?.toString() === rId));
        });
        if (availableResource || resources.length === 0) {
          slotIsAvailable = true;
          if (availableResource) slot.resourceId = availableResource.toString();
        } else {
          status = 'booked';
        }
      } else {
        slotIsAvailable = true;
      }
    }

    if (slotIsAvailable) {
      status = 'available';
      spotsLeft = capacityLimit - serviceOccupiedCapacity;
    }

    availableSlots.push({
      ...slot,
      status,
      spotsLeft: slotIsAvailable ? spotsLeft : 0,
      totalSpots: capacityLimit,
      isAvailable: slotIsAvailable,
      heldBy: overlappingHolds.length > 0 ? overlappingHolds[0].customerId : null
    });
  }

  return availableSlots;
};

module.exports = { calculateAvailability };
