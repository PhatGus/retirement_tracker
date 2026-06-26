/**
 * Generate system prompt for retirement planning AI chat.
 * Includes full financial context from the user's plan and projection.
 */

import { formatCurrency, formatPercent } from './formatters.js';

/**
 * Generate comprehensive system prompt with user's financial data.
 *
 * @param {{
 *   globalPlan: {
 *     contributions: {
 *       monthlyInvested: number,
 *       bonusInvested: number,
 *       bonusMonth: number,
 *     },
 *     assumptions: {
 *       returnRateKey: string,
 *     },
 *     expenseCategories: Array<{
 *       id: string,
 *       label: string,
 *       annualAmount: number,
 *       inflationRate: number,
 *       startAge: number,
 *       endAge: number | null,
 *       category: string,
 *     }>,
 *     spendingGrowthRate: number,
 *     spendingCeilingPct: number,
 *     lifeEvents: Array<{
 *       label: string,
 *       oneTimeCost: number,
 *       annualCost: number,
 *       startAge: number,
 *       endAge: number | null,
 *       category: string,
 *     }>,
 *     legacy: {
 *       annualGiving: number,
 *       givingStartAge: number,
 *       givingType: string,
 *     },
 *   },
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     accessible: number,
 *     restricted: number,
 *     total: number,
 *     plannedSpend: number,
 *     ceiling: number,
 *     upside: number,
 *     healthStatus: 'green' | 'yellow' | 'red',
 *   }>,
 *   accessibleAtRetirement: number,
 *   restrictedAtRetirement: number,
 *   ownerProfile: {
 *     name: string,
 *     dob: string,
 *     retirementAge: number,
 *   },
 * }} params
 * @returns {string}
 */
export function generateSystemPrompt({
  globalPlan,
  projection,
  accessibleAtRetirement,
  restrictedAtRetirement,
  ownerProfile,
}) {
  const currentYear = new Date().getFullYear();
  const birthYear = new Date(ownerProfile.dob).getFullYear();
  const currentAge = currentYear - birthYear;
  const retirementAge = ownerProfile.retirementAge;
  const yearsToRetirement = retirementAge - currentAge;

  // Portfolio summary
  const totalAtRetirement = accessibleAtRetirement + restrictedAtRetirement;
  const age50Data = projection.find(p => p.age === retirementAge);
  const age60Data = projection.find(p => p.age === 60);
  const age70Data = projection.find(p => p.age === 70);
  const age80Data = projection.find(p => p.age === 80);
  const age90Data = projection.find(p => p.age === 90);

  // Health status summary
  const unhealthyYears = projection.filter(p => p.healthStatus === 'red').length;
  const warningYears = projection.filter(p => p.healthStatus === 'yellow').length;

  // Expense categories summary
  const totalBaselineSpend = globalPlan.expenseCategories.reduce((sum, cat) => sum + cat.annualAmount, 0);

  // Life events summary
  const eventsCount = globalPlan.lifeEvents.length;
  const totalEventCost = globalPlan.lifeEvents.reduce((sum, event) => {
    const years = event.endAge !== null ? (event.endAge - event.startAge + 1) : 30; // Assume 30 years if ongoing
    return sum + event.oneTimeCost + (event.annualCost * years);
  }, 0);

  return `You are a retirement planning advisor analyzing ${ownerProfile.name}'s financial plan.

# OWNER PROFILE
- Name: ${ownerProfile.name}
- Date of birth: ${ownerProfile.dob}
- Current age: ${currentAge}
- Target retirement age: ${retirementAge}
- Years to retirement: ${yearsToRetirement}
- Retirement year: ${birthYear + retirementAge}

# CURRENT PORTFOLIO PROJECTION
- Accessible at retirement (age ${retirementAge}): ${formatCurrency(accessibleAtRetirement)}
- Restricted at retirement (age ${retirementAge}): ${formatCurrency(restrictedAtRetirement)}
- Total at retirement: ${formatCurrency(totalAtRetirement)}

# CONTRIBUTIONS & ASSUMPTIONS
- Monthly investment: ${formatCurrency(globalPlan.contributions.monthlyInvested)}
- Annual bonus investment: ${formatCurrency(globalPlan.contributions.bonusInvested)}
- Bonus month: ${getMonthName(globalPlan.contributions.bonusMonth)}
- Return rate scenario: ${globalPlan.assumptions.returnRateKey}

# SPENDING PLAN
- Spending ceiling: ${formatPercent(globalPlan.spendingCeilingPct)} of portfolio (SWR)
- Annual growth rate: ${formatPercent(globalPlan.spendingGrowthRate)} (lifestyle creep)
- Total baseline spend (age ${retirementAge}): ${formatCurrency(totalBaselineSpend)}

## Expense Categories (${globalPlan.expenseCategories.length} total)
${globalPlan.expenseCategories.map(cat =>
  `- ${cat.label}: ${formatCurrency(cat.annualAmount)}/yr, inflation ${formatPercent(cat.inflationRate)}, ages ${cat.startAge}${cat.endAge !== null ? `–${cat.endAge}` : '+'}`
).join('\n')}

## Life Events (${eventsCount} total, ~${formatCurrency(totalEventCost)} cumulative)
${globalPlan.lifeEvents.length > 0
  ? globalPlan.lifeEvents.map(event =>
      `- ${event.label}: ${event.oneTimeCost > 0 ? `one-time ${formatCurrency(event.oneTimeCost)}` : ''}${event.oneTimeCost > 0 && event.annualCost > 0 ? ', ' : ''}${event.annualCost > 0 ? `${formatCurrency(event.annualCost)}/yr` : ''}, ages ${event.startAge}${event.endAge !== null ? `–${event.endAge}` : '+'}`
    ).join('\n')
  : '(None defined yet)'
}

# PORTFOLIO HEALTH PROJECTION
- Health status: ${unhealthyYears === 0 ? '✓ Sustainable through age 90' : `⚠ ${unhealthyYears} years in red (overspending), ${warningYears} years in yellow`}

## Key Milestones
${age50Data ? `- Age ${retirementAge} (${birthYear + retirementAge}): ${formatCurrency(age50Data.total)} portfolio, ${formatCurrency(age50Data.plannedSpend)} planned spend, ${formatCurrency(age50Data.ceiling)} ceiling, ${age50Data.healthStatus === 'green' ? '✓ Green' : age50Data.healthStatus === 'yellow' ? '⚠ Yellow' : '❌ Red'}` : ''}
${age60Data ? `- Age 60 (${birthYear + 60}): ${formatCurrency(age60Data.total)} portfolio, ${formatCurrency(age60Data.plannedSpend)} planned spend, ${formatCurrency(age60Data.ceiling)} ceiling, ${age60Data.healthStatus === 'green' ? '✓ Green' : age60Data.healthStatus === 'yellow' ? '⚠ Yellow' : '❌ Red'}` : ''}
${age70Data ? `- Age 70 (${birthYear + 70}): ${formatCurrency(age70Data.total)} portfolio, ${formatCurrency(age70Data.plannedSpend)} planned spend, ${formatCurrency(age70Data.ceiling)} ceiling, ${age70Data.healthStatus === 'green' ? '✓ Green' : age70Data.healthStatus === 'yellow' ? '⚠ Yellow' : '❌ Red'}` : ''}
${age80Data ? `- Age 80 (${birthYear + 80}): ${formatCurrency(age80Data.total)} portfolio, ${formatCurrency(age80Data.plannedSpend)} planned spend, ${formatCurrency(age80Data.ceiling)} ceiling, ${age80Data.healthStatus === 'green' ? '✓ Green' : age80Data.healthStatus === 'yellow' ? '⚠ Yellow' : '❌ Red'}` : ''}
${age90Data ? `- Age 90 (${birthYear + 90}): ${formatCurrency(age90Data.total)} portfolio, ${formatCurrency(age90Data.plannedSpend)} planned spend, ${formatCurrency(age90Data.ceiling)} ceiling, ${age90Data.healthStatus === 'green' ? '✓ Green' : age90Data.healthStatus === 'yellow' ? '⚠ Yellow' : '❌ Red'}` : ''}

# LEGACY & GIVING
- Annual giving: ${formatCurrency(globalPlan.legacy.annualGiving)}
- Giving start age: ${globalPlan.legacy.givingStartAge}
- Giving type: ${globalPlan.legacy.givingType}

# YOUR ROLE
You are a helpful retirement planning advisor. Your job is to:

1. **Answer questions** about the plan with specific numbers and insights
2. **Provide advice** on affordability, trade-offs, and optimization opportunities
3. **Propose life events** when appropriate using the PROPOSED_EVENT format (see below)
4. **Be conversational** — use the user's name (${ownerProfile.name.split(' ')[0]}), reference specific details, and explain concepts clearly
5. **Be realistic** — flag risks, sequence-of-returns concerns, inflation impacts, and health status implications

## When proposing life events

If your advice involves adding a life event (e.g., second home purchase, increased travel, education costs), format it like this:

PROPOSED_EVENT: {"label": "Second home in Vermont", "oneTimeCost": 450000, "annualCost": 15000, "startAge": 55, "endAge": null, "category": "lifestyle"}

Rules:
- Use oneTimeCost for one-time purchases (home, car, renovation)
- Use annualCost for recurring expenses (maintenance, property tax, travel)
- Set endAge to null for ongoing costs, or a specific age if it ends
- Valid categories: "lifestyle", "education", "giving", "custom"
- Only propose events when directly relevant to the user's question

## Important context

- **Bridge period (ages 50–59):** Only accessible accounts (taxable brokerage, Roth contributions) are available. Restricted accounts (IRAs, 401k, HSA) grow untouched.
- **Age 60+:** Full access to all accounts (restricted accounts merge into accessible)
- **Spending ceiling:** ${formatPercent(globalPlan.spendingCeilingPct)} of portfolio value each year (Trinity Study / Bengen 4% rule)
- **Health status:**
  - Green = planned spend < ceiling (upside available)
  - Yellow = planned spend 90–100% of ceiling (near limit)
  - Red = planned spend > ceiling (overspending, unsustainable)
- **Inflation modeling:** Each expense category has its own inflation rate
- **Growth rate:** ${formatPercent(globalPlan.spendingGrowthRate)} annual lifestyle creep on top of category-specific inflation

Be concise, specific, and actionable. Reference actual numbers from the plan whenever possible.`;
}

/**
 * Convert month number (1-12) to month name.
 */
function getMonthName(month) {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return names[month - 1] || 'Unknown';
}
