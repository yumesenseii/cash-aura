"use client";

import Link from "next/link";
import { DateChip } from "@/components/ui/DateChip";
import { SectionHead, Surface, textAction } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { dueLabel, openPayments, paymentPlan } from "@/lib/payments";
import { formatPeso, roundCents } from "@/lib/utils";

/** The next payments due, shown on Home so they are hard to forget. */
export function HomePayments() {
  const { state, today } = useCashora();
  const plans = openPayments(state.payments).map((payment) => ({
    payment,
    plan: paymentPlan(payment, state.transactions, today.dayId),
  }));
  const forToday = roundCents(plans.reduce((s, p) => s + p.plan.leftToday, 0));

  const dueNow = roundCents(
    plans
      .filter((p) => p.plan.daysLeft <= 0)
      .reduce((s, p) => s + p.plan.remaining, 0),
  );

  return (
    <Surface>
      <SectionHead
        title="Payments coming up"
        action={
          <Link href="/app/payments" className={textAction}>
            {plans.length ? "See all" : "Add one"}
          </Link>
        }
      />
      {plans.length === 0 ? (
        <p className="text-sm text-[var(--color-deep)]/75">
          Loans, bills or money you borrowed. Add them so you don&apos;t forget.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {plans.slice(0, 3).map(({ payment, plan }) => (
              <li key={payment.id} className="flex items-center gap-3">
                <DateChip dayId={payment.dueDate} urgent={plan.daysLeft <= 3} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{payment.name}</p>
                  <p
                    className={`text-sm ${
                      plan.daysLeft <= 3
                        ? "font-semibold text-[var(--color-brown)]"
                        : "text-[var(--color-deep)]/75"
                    }`}
                  >
                    {dueLabel(plan.daysLeft)}
                  </p>
                </div>
                <p className="shrink-0 text-lg font-bold tabular-nums">
                  {formatPeso(payment.amount)}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-[var(--color-tan)] px-4 py-3 text-sm font-medium text-[#4f2f1a]">
            {dueNow > 0
              ? `${formatPeso(dueNow)} is due now.`
              : forToday > 0
                ? `Set aside ${formatPeso(forToday)} today to pay on time.`
                : "You've set aside enough for today."}
          </p>
        </>
      )}
    </Surface>
  );
}
