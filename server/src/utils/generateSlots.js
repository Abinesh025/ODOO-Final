const { timeToMinutes, minutesToTime } = require('./timeHelpers');

const getDayName = (dateStr) => {
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const date = new Date(dateStr);
  return days[date.getDay()];
};

const generateSlotsFromRange = (start, end, duration, bufferBefore = 0, bufferAfter = 0) => {
  const slots = [];
  // start and end are already numbers now
  let current = start;
  const endMin = end;

  while (current + duration <= endMin) {
    slots.push({
      startTime: minutesToTime(current),
      endTime: minutesToTime(current + duration),
      startTimeNum: current,
      endTimeNum: current + duration,
    });
    current += duration + bufferAfter + bufferBefore;
  }
  return slots;
};

const generateSlots = (service, dateStr) => {
  const { scheduleType, weeklySchedule, flexibleSchedule, duration } = service;
  let availableRanges = [];

  if (scheduleType === 'weekly') {
    const dayName = getDayName(dateStr);
    const dayConfig = weeklySchedule[dayName];
    if (!dayConfig || !dayConfig.enabled) return [];
    availableRanges = dayConfig.slots || [];
  } else if (scheduleType === 'flexible') {
    const dateToCompare = new Date(dateStr).toISOString().split('T')[0];
    const found = (flexibleSchedule || []).find((f) => {
      const fDate = new Date(f.date).toISOString().split('T')[0];
      return fDate === dateToCompare;
    });
    if (!found) return [];
    availableRanges = found.slots || [];
  }

  let allSlots = [];
  for (const range of availableRanges) {
    const slots = generateSlotsFromRange(
      range.start,
      range.end,
      duration,
      service.bufferBefore || 0,
      service.bufferAfter || 0
    );
    allSlots = allSlots.concat(slots);
  }

  // Remove past slots if today
  const today = new Date().toISOString().split('T')[0];
  if (dateStr === today) {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    allSlots = allSlots.filter((s) => s.startTimeNum > nowMinutes);
  }

  return allSlots;
};

module.exports = { generateSlots, getDayName };
