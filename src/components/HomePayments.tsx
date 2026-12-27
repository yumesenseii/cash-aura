"use client";

import Link from "next/link";
import { Surface } from "@/components/ui/Surface";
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

  return (
    <Surface className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Payments coming up</h2>
        <Link
          href="/app/payments"
          className="-my-2 py-2 text-sm font-semibold underline underline-offset-2"
        >
          {plans.length ? "See all" : "Add one"}
        </Link>
      </div>
      {plans.length === 0 ? (
        <p className="mt-1 text-sm">
          Loans, bills or money you borrowed. Add them so you don&apos;t forget.
        </p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-[var(--color-mist)]">
            {plans.slice(0, 3).map(({ payment, plan }) => (
              <li
                key={payment.id}
                className="flex items-baseline justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{payment.name}</p>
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
                <p className="shrink-0 font-semibold tabular-nums">
                  {formatPeso(payment.amount)}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-1 rounded-xl bg-[var(--color-tan)] px-3 py-2.5 text-sm font-medium text-[#4f2f1a]">
            {forToday > 0
              ? `Set aside ${formatPeso(forToday)} today to pay on time.`
              : "You've set aside enough for today."}
          </p>
        </>
      )}
    </Surface>
  );
}
