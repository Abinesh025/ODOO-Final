/**
 * Formats an ISO date string to a readable local date and time string
 * @param {string|Date} isoString - The ISO date string or Date object
 * @returns {string} Formatted date and time
 */
export const formatDateTime = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Formats an ISO date string to a readable local date string
 * @param {string|Date} isoString - The ISO date string or Date object
 * @returns {string} Formatted date
 */
export const formatDate = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Formats an ISO date string to a readable local time string
 * @param {string|Date} isoString - The ISO date string or Date object
 * @returns {string} Formatted time
 */
export const formatTime = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Formats minutes from midnight to HH:mm AM/PM
 * @param {number} minutes - Minutes from midnight
 * @returns {string} Formatted time
 */
export const formatMinutesToTime = (minutes) => {
  if (typeof minutes !== 'number') return minutes;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 || 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${period}`;
};
