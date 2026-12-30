const LABEL_OVERRIDES = {
  ON_CALL: 'On Call',
  AVAILABLE: 'Available',
  BREAK: 'On Break',
  OFFLINE: 'Offline',
  ANSWERED: 'Answered',
  MISSED: 'Missed',
  OPEN: 'Open',
  ACKNOWLEDGED: 'Acknowledged',
  RESOLVED: 'Resolved',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  IMPROVED: 'Improved',
  DECLINED: 'Declined',
  STABLE: 'Stable',
  IMPROVING: 'Improving',
  DECLINING: 'Declining',
  TARGET_REACHED: 'Target Reached',
  NO_CHANGE: 'No Change',
  NO_DATA: 'No Data',
  NO_COMPARISON: 'No Comparison',
  SHORT_STAFFED: 'Short Staffed',
  OK: 'OK',
  HIGH_MISSED_RATE: 'Missed Calls',
  INCREASED_HANDLE_TIME: 'Handle Time',
  LOW_SATISFACTION: 'Satisfaction',
  QUEUE_OVERLOAD: 'Queue Overload',
  LOW_AVAILABILITY: 'Availability',
  FIRST_CALL_RESOLUTION: 'First Call Resolution',
  HANDLE_TIME: 'Handle Time',
  CUSTOMER_WAIT: 'Customer Wait',
  CUSTOMER_SATISFACTION: 'Customer Satisfaction',
  GENERAL: 'General Coaching',
}

export function formatLabel(value) {
  if (!value) return '-'
  if (LABEL_OVERRIDES[value]) return LABEL_OVERRIDES[value]
  return String(value)
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}
