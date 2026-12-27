import { AnimatedPeso } from "@/components/ui/AnimatedPeso";

const BILLS: [number, string][] = [
  [1000, "#a9cdea"],
  [500, "#f0d37a"],
  [200, "#b4d3a4"],
  [100, "#bcabdb"],
  [50, "#e6a098"],
  [20, "#f0b27a"],
];

/** The fewest bills that make up the amount, largest first. */
function billsFor(amount: number) {
  const bills: [number, string][] = [];
  let left = amount;
  for (const bill of BILLS) {
    while (left >= bill[0] && bills.length < 6) {
      bills.push(bill);
      left -= bill[0];
    }
  }
  return bills;
}

export function SafeWallet({
  amount,
  label,
  note,
}: {
  amount: number;
  label: string;
  note?: string;
}) {
  const bills = billsFor(amount);
  const step = bills.length > 1 ? 4.4 / (bills.length - 1) : 0;

  return (
    <div className="wallet">
      <div className="wallet-back" />
      {bills.map(([value, color], i) => (
        <div
          key={`${i}-${value}`}
          aria-hidden
          className="wallet-bill"
          style={{
            background: `linear-gradient(120deg, #ffffff66, transparent 60%), ${color}`,
            animationDelay: `${i * 70}ms`,
            top: `${(bills.length > 1 ? 0.6 : 2.6) + i * step}rem`,
            marginLeft: `${((i * 37) % 9) - 3}px`,
            transform: `rotate(${(((i * 53) % 7) - 3) * 0.8}deg)`,
          }}
        >
          {value}
        </div>
      ))}
      <div className="wallet-front">
        <p className="text-[15px]">{label}</p>
        <p className="text-[2.7rem] font-bold leading-tight tracking-tight tabular-nums">
          <AnimatedPeso amount={amount} />
        </p>
        {note && <p className="text-sm text-white/90">{note}</p>}
      </div>
    </div>
  );
}
