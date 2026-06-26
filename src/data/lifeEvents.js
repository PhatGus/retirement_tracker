/**
 * Life event data model and pre-built event types.
 * Used in the "Life in Retirement" tab for planning one-time and recurring costs.
 */

/**
 * Event categories
 */
export const EVENT_CATEGORIES = {
  LIFESTYLE: 'lifestyle',
  GIVING: 'giving',
  EDUCATION: 'education',
  CUSTOM: 'custom',
};

/**
 * Pre-built event type templates
 */
export const PRE_BUILT_EVENT_TYPES = [
  {
    id: 'lake-house',
    label: 'Lake house',
    icon: '🏡',
    oneTimeCost: 800000,
    annualCost: 25000,
    category: EVENT_CATEGORIES.LIFESTYLE,
    description: 'Purchase and maintain a vacation property',
  },
  {
    id: 'boat',
    label: 'Boat',
    icon: '⛵',
    oneTimeCost: 150000,
    annualCost: 15000,
    category: EVENT_CATEGORIES.LIFESTYLE,
    description: 'Purchase and maintain a boat',
  },
  {
    id: 'first-class-travel',
    label: 'First class travel',
    icon: '✈️',
    oneTimeCost: 0,
    annualCost: 20000,
    category: EVENT_CATEGORIES.LIFESTYLE,
    description: 'Annual first class travel budget',
  },
  {
    id: 'major-trip',
    label: 'Major trip',
    icon: '🌍',
    oneTimeCost: 0,
    annualCost: 30000,
    category: EVENT_CATEGORIES.LIFESTYLE,
    description: 'Annual major international trip',
  },
  {
    id: 'college-tuition',
    label: 'College tuition',
    icon: '🎓',
    oneTimeCost: 0,
    annualCost: 60000,
    category: EVENT_CATEGORIES.EDUCATION,
    description: 'Annual college tuition costs',
  },
  {
    id: 'gift-to-kids',
    label: 'Gift to kids',
    icon: '🎁',
    oneTimeCost: 0, // User specifies amount
    annualCost: 0,
    category: EVENT_CATEGORIES.GIVING,
    description: 'One-time gift to children',
  },
  {
    id: 'custom',
    label: 'Custom event',
    icon: '✏️',
    oneTimeCost: 0,
    annualCost: 0,
    category: EVENT_CATEGORIES.CUSTOM,
    description: 'Custom life event',
  },
];

/**
 * Create a new life event from a template or custom values.
 *
 * @param {string} templateId - ID of pre-built template, or 'custom'
 * @param {Partial<{
 *   label: string,
 *   icon: string,
 *   oneTimeCost: number,
 *   annualCost: number,
 *   startAge: number,
 *   endAge: number | null,
 * }>} overrides - Custom values to override template defaults
 * @returns {{
 *   id: string,
 *   label: string,
 *   icon: string,
 *   oneTimeCost: number,
 *   annualCost: number,
 *   startAge: number,
 *   endAge: number | null,
 *   category: string,
 * }}
 */
export function createLifeEvent(templateId, overrides = {}) {
  const template = PRE_BUILT_EVENT_TYPES.find((t) => t.id === templateId) || PRE_BUILT_EVENT_TYPES.find((t) => t.id === 'custom');

  return {
    id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    label: template.label,
    icon: template.icon,
    oneTimeCost: template.oneTimeCost,
    annualCost: template.annualCost,
    startAge: 60, // Default to age 60
    endAge: null, // null = ongoing
    category: template.category,
    ...overrides,
  };
}

/**
 * Calculate the total cost of an event over a given age range.
 *
 * @param {{
 *   oneTimeCost: number,
 *   annualCost: number,
 *   startAge: number,
 *   endAge: number | null,
 * }} event
 * @param {number} minAge - Minimum age for calculation (e.g., 50)
 * @param {number} maxAge - Maximum age for calculation (e.g., 90)
 * @returns {number}
 */
export function calculateEventTotalCost(event, minAge, maxAge) {
  const { oneTimeCost, annualCost, startAge, endAge } = event;

  // One-time cost only counts if event starts within range
  const oneTime = startAge >= minAge && startAge <= maxAge ? oneTimeCost : 0;

  // Annual cost counts for each year event is active
  const effectiveStartAge = Math.max(startAge, minAge);
  const effectiveEndAge = endAge === null ? maxAge : Math.min(endAge, maxAge);
  const yearsActive = Math.max(0, effectiveEndAge - effectiveStartAge + 1);
  const recurring = annualCost * yearsActive;

  return oneTime + recurring;
}

/**
 * Check if an event is active at a given age.
 *
 * @param {{
 *   startAge: number,
 *   endAge: number | null,
 * }} event
 * @param {number} age
 * @returns {boolean}
 */
export function isEventActiveAtAge(event, age) {
  if (age < event.startAge) return false;
  if (event.endAge === null) return true;
  return age <= event.endAge;
}

/**
 * Get the cost impact of an event at a specific age.
 *
 * @param {{
 *   oneTimeCost: number,
 *   annualCost: number,
 *   startAge: number,
 *   endAge: number | null,
 * }} event
 * @param {number} age
 * @returns {number}
 */
export function getEventCostAtAge(event, age) {
  if (!isEventActiveAtAge(event, age)) return 0;

  // Add one-time cost only in the start year
  const oneTime = age === event.startAge ? event.oneTimeCost : 0;

  // Add annual cost if event is active
  return oneTime + event.annualCost;
}
