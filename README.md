# kakeibo-household-budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/noah-muse/kakeibo-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/noah-muse/kakeibo-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Kakeibo — Our Household Budget is a static, dependency-free website for one fictional family, the Aoyamas of Yokohama (two adults and a seven-year-old), run on the Japanese kakeibo method of sorting every yen into Needs, Wants, Culture and Extras. It opens on November 2026 with income of ¥548,000, ¥317,385 spent and ¥150,000 saved, and every figure on every page is computed from one ledger in `app/data.js`: a dashboard with a Sep/Oct/Nov month switcher, category bar chart, four-pillar split, budget health cards, recent transactions and upcoming bills; a filterable, searchable, sortable transaction list; budget-versus-actual with a live "what if we ate out less" slider; four savings goals with projected finish dates and one-off contribution calculators; a recurring-bills table with a November calendar of bill days and paydays; savings-goal and loan calculators; and a page on how the family runs its weekly review and month-end reflection. Charts are inline SVG, the layout works from a 390px phone to a desktop, and nothing is fetched from the network.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
node main.ts    # hands the site in: writes app/, screenshots/ and dossier.json to the output dir
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=y2jvf5cp&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
