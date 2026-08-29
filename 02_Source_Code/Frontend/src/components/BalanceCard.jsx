/**
 * BalanceCard — displays a single leave type balance (ANNUAL or SICK).
 *
 * Props:
 *   leaveType      {string}  "ANNUAL" | "SICK"
 *   totalQuota     {number}
 *   used           {number}
 *   remaining      {number}
 *   carryForward   {number}
 *   year           {number}
 */
export default function BalanceCard({
  leaveType,
  totalQuota,
  used,
  remaining,
  carryForward,
  year,
}) {
  const pct = totalQuota > 0 ? Math.round((remaining / totalQuota) * 100) : 0;
  const emoji = leaveType === "ANNUAL" ? "🏖️" : "🏥";

  return (
    <div className="balance-card">
      <div className="type-label">
        {emoji} {leaveType} LEAVE · {year}
      </div>
      <div className="remaining">{remaining}</div>
      <div className="quota-info">
        {used} used · {totalQuota} total quota
        {carryForward > 0 && ` · ${carryForward} carried forward`}
      </div>
      <div className="balance-bar">
        <div
          className="balance-bar-fill"
          style={{ width: `${pct}%` }}
          title={`${pct}% remaining`}
        />
      </div>
    </div>
  );
}
