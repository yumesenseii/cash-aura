# Cashora Manual QA Checklist

Manual Pass/Fail tests for the Cashora PWA (physical cash companion — **not** a wallet or bank app).

**How to use**

1. Run `npm run dev` and open the app (usually `http://localhost:3000` or `3001`).
2. For a clean onboarding test, clear site data for localhost (or use Profile → Reset).
3. Mark each **Result** as `PASS` or `FAIL`. Add a short note if FAIL.

**Scoring**

- **Demo-ready:** TC01–TC08, TC10–TC11, TC14–TC15, TC18–TC20 all PASS  
- **Strong MVP:** also TC09, TC12–TC13, TC16–TC17 PASS  
- Core money math failures (TC03–TC06) = not ready  

---

## Test cases

| ID | Area | Test case | Steps | Expected | Result |
|----|------|-----------|-------|----------|--------|
| TC01 | Landing | Open landing | Go to `/` | Shows Cashora name, tagline, Open Cashora CTA, iPhone install tips | ☐ PASS ☐ FAIL |
| TC02 | Onboarding | First-time setup | Clear site data → open `/app` → complete onboarding (name + starting cash; optional goal/savings) | Lands on Home with starting cash on timeline | ☐ PASS ☐ FAIL |
| TC03 | Home | Safe to Spend math | Set starting ₱500 → save ₱100 → spend ₱50 | Safe to Spend shows ₱350 (Starting − Spent − Saved) | ☐ PASS ☐ FAIL |
| TC04 | Home | Add expense | Home → + Add Expense → enter amount + category → Save | Timeline shows expense; Spent updates; Safe to Spend decreases | ☐ PASS ☐ FAIL |
| TC05 | Home | Add savings | Home → + Add Savings → amount → select goal (if any) → Save | Timeline shows savings; Saved updates; linked goal progress increases | ☐ PASS ☐ FAIL |
| TC06 | Home | Persistence | Log expense/savings → refresh the page | Data still present (local storage) | ☐ PASS ☐ FAIL |
| TC07 | History | Filters | Open History → change Period, Type, Category dropdown, and Search | Filtered list updates correctly; no crash; no horizontal chip clutter | ☐ PASS ☐ FAIL |
| TC08 | History | Grouped day view | With at least one day’s logs | Day groups show Starting Cash → transactions → Ending Cash | ☐ PASS ☐ FAIL |
| TC09 | History | Edit / delete transaction | Tap an expense → Edit amount → Save; then open again → Delete | Amount updates; delete removes transaction and updates totals | ☐ PASS ☐ FAIL |
| TC10 | Goals | Create goal | Goals → Create → name, target, current, date, category → save | Goal appears under Active; pace hint shows if target date set | ☐ PASS ☐ FAIL |
| TC11 | Goals | Add to goal | Open goal card → Add Savings → amount | Goal progress, remaining, and milestones update | ☐ PASS ☐ FAIL |
| TC12 | Goals | Complete goal | Add savings until current ≥ target | Goal moves to Completed section | ☐ PASS ☐ FAIL |
| TC13 | Goals | Edit / delete goal | Edit goal name/target; Delete another (or same) goal | Edits persist; delete removes goal | ☐ PASS ☐ FAIL |
| TC14 | Insights | Narrative & charts | Open Insights with some week activity | Shows week story, activity chart, spent/saved, categories or empty guidance | ☐ PASS ☐ FAIL |
| TC15 | Profile | Settings | Change display name, allowance rhythm, reminder → refresh | Values persist | ☐ PASS ☐ FAIL |
| TC16 | Profile | Export backup | Profile → Export backup (JSON) | JSON file downloads | ☐ PASS ☐ FAIL |
| TC17 | Profile | Reset data | Profile → Reset all data → confirm | Returns to onboarding; previous logs cleared | ☐ PASS ☐ FAIL |
| TC18 | Nav | Bottom navigation | Tap Home, Payments, Goals, History, Insights, then the round Profile button at the top | Each page opens; nav stays visible (except onboarding) | ☐ PASS ☐ FAIL |
| TC19 | Identity | Not a bank / wallet | Skim Landing, Home, Profile About/FAQ | Messaging is cash companion; not GCash/Maya/bank/wallet claims | ☐ PASS ☐ FAIL |
| TC20 | Build | Production build | From project root: `npm run build` | Build completes with exit code 0 and no TypeScript errors | **PASS** |
| TC21 | Home | Open past midnight | Open + Add Expense before midnight, save it after midnight | Form asks for the new day's starting cash; expense is saved under the new day | ☐ PASS ☐ FAIL |
| TC22 | Home | Edit starting cash | Log an expense, then timeline → Edit start → new amount | Starting cash stays first in the timeline and keeps its time | ☐ PASS ☐ FAIL |
| TC23 | Profile | Starting cash needs Save | Tap in and out of Starting cash; then change it and tap Save | Nothing changes until Save; an unstarted day is never started from Profile | ☐ PASS ☐ FAIL |
| TC24 | Home | Daily Cash Check stays done | After the reminder time tap I'm done → open History → back to Home | Check stays hidden until the next day | ☐ PASS ☐ FAIL |
| TC25 | Home | Over the cash left | Try to spend, then save, more than Safe to Spend | Expense warns before Save anyway; savings are not allowed | ☐ PASS ☐ FAIL |
| TC26 | All | Centavos | Log ₱10.50 | Shows ₱10.50 everywhere; whole amounts still show without decimals | ☐ PASS ☐ FAIL |
| TC27 | Payments | Add a loan | Payments → Add payment → name, amount, due date, Every month, payments left | Listed by due date with days left and a daily amount to set aside; also on Home | ☐ PASS ☐ FAIL |
| TC28 | Payments | Set money aside | Set aside → use the suggested amount | Safe to Spend goes down; the payment's bar fills; shows Done for today | ☐ PASS ☐ FAIL |
| TC29 | Payments | Mark as paid | Mark as paid with some money set aside | Only the missing part is logged as an expense; monthly payments move to the next due date | ☐ PASS ☐ FAIL |
| TC30 | Payments | Undo | Paid → Undo | The payment, its due date and the logged expense go back to how they were | ☐ PASS ☐ FAIL |
| TC31 | Payments | Calendar reminders | Add reminders to calendar on an iPhone, then add the events | Events appear on the due dates with alerts 3 days before and on the day | ☐ PASS ☐ FAIL |
| TC32 | Goals | Swipe actions | Swipe a goal left → Archive; open Archived → swipe → Restore; swipe → Delete | Goal moves to Archived and back; Delete asks first; tapping a goal opens its details | ☐ PASS ☐ FAIL |
| TC33 | App | Opening intro | Close the app fully and open it; then switch tabs and refresh | Intro with the Cashora avatar plays once, for about 2 seconds; tapping skips it; it does not replay on tabs or refresh | ☐ PASS ☐ FAIL |
| TC34 | Profile | Morning reminder | From the Home Screen app: Profile → turn on Every morning at 8 → Allow | A first notification arrives right away; the next comes between 8:00 and 8:59 AM and names any payment due within 3 days | ☐ PASS ☐ FAIL |
| TC35 | Payments | Swipe actions | Swipe a payment right → Set aside or Paid; swipe left → Archive or Delete; tap it | Right opens the matching form; Archive moves it to Archived and stops its reminders; tapping opens its details | ☐ PASS ☐ FAIL |

---

## Tester notes

| Field | Value |
|-------|--------|
| Tester name | |
| Date | |
| Browser / device | |
| App URL | |
| Build TC20 (automated check) | **PASS** — `npm run build` exit 0 (Next.js 16.3.4, TypeScript OK) |
| Overall | ☐ Demo-ready ☐ Strong MVP ☐ Not ready |
| Failures / bugs | |

---

## Automated tests

Unit tests (Vitest) cover core logic in `src/lib/utils.ts`, `src/lib/ledger.ts`, `src/lib/payments.ts` and `src/lib/calendar.ts`:

```bash
npm test
```

Mapped roughly to: TC03 (Safe to Spend), category mapping, goal remaining/pace/milestones, `formatPeso`.

### Playwright later (TC01–TC18)

Browser E2E can automate UI flows from this checklist:

1. Add Playwright (`npx playwright install`)
2. Seed/clear `localStorage` per test
3. Cover landing → onboarding → Home expense/savings → History edit → Goals CRUD → Profile export

Keep unit tests for math; use Playwright for navigation and forms.

---

## Product reminder

Cashora tracks **physical cash** (baon / allowance).  
Tagline: *Your everyday cash, made visible.*  
*Not a wallet. Not a bank. Your cash companion.*
