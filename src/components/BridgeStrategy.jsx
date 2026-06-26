const BRIDGE_STEPS = [
  { priority: 1, source: 'Joint Brokerage (taxable)', note: 'Primary source — no restrictions, manage LTCG rate' },
  { priority: 2, source: 'Roth IRA contribution basis', note: 'Tax-free, penalty-free at any age' },
  { priority: 3, source: '72(t) SEPP from Traditional IRA', note: 'If above sources insufficient — locks payment schedule' },
  { priority: 4, source: 'HSA', note: 'Qualified medical expenses only' },
  { priority: 5, source: '⚠ Avoid: 401k / IRA non-SEPP', note: '10% penalty + taxes before 59.5' },
];

export default function BridgeStrategy() {
  return (
    <div className="p-6 bg-amber-50 border border-amber-200 rounded-xl">
      <h3 className="text-lg font-semibold text-amber-900 mb-1">Bridge Strategy · Ages 50–59.5</h3>
      <p className="text-sm text-amber-800 mb-4">
        Withdrawal priority order before penalty-free account access at 59.5.
      </p>
      <ol className="space-y-2">
        {BRIDGE_STEPS.map((s) => (
          <li key={s.priority} className="flex gap-3 text-sm">
            <span className="font-bold text-amber-700 w-4 shrink-0">{s.priority}.</span>
            <div>
              <span className="font-medium">{s.source}</span>
              <span className="text-gray-600"> — {s.note}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
