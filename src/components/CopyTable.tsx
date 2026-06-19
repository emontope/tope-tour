"use client";

import CopyField from "./CopyField";

export interface CopyTableRow {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
  sensitive?: boolean;
}

interface CopyTableProps {
  rows: CopyTableRow[];
  className?: string;
}

/**
 * Structured copy-to-clipboard table.
 * Renders a list of Label / Value / Copy rows in a clean table layout.
 *
 * Usage:
 * <CopyTable rows={[
 *   { label: "Referral Code", value: user.referralCode, mono: true },
 *   { label: "Transaction ID", value: tx.txId, mono: true },
 *   { label: "Room Password", value: password, sensitive: true },
 * ]} />
 */
export default function CopyTable({ rows, className = "" }: CopyTableProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {rows.map((row, i) => (
        <CopyField
          key={i}
          label={row.label}
          value={row.value}
          mono={row.mono}
          sensitive={row.sensitive}
        />
      ))}
    </div>
  );
}
