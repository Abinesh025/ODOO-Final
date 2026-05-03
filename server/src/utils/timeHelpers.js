/**
 * Converts HH:mm string to minutes from midnight
 * @param {string} timeStr - Time in HH:mm format
 * @returns {number} Minutes from midnight (0-1439)
 */
const timeToMinutes = (timeStr) => {
  if (typeof timeStr === 'number') return timeStr;
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + (minutes || 0);
};

/**
 * Converts minutes from midnight to HH:mm string
 * @param {number} totalMinutes - Minutes from midnight
 * @returns {string} Time in HH:mm format
 */
const minutesToTime = (totalMinutes) => {
  if (typeof totalMinutes !== 'number') return totalMinutes;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

module.exports = {
  timeToMinutes,
  minutesToTime,
};
