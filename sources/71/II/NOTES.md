# Notes on differences with the published tables (71 / II League)

- **ოუშენის ექვსეული (`t-oushenis-ekvseuli`), tour 5 (13.12.2026):** the published standings show a non-italic `0`, but the team is not in the tour 5 results. Decision (owner, 18.12.2026): keep the missed-tour rule, i.e. the tour minimum (3). Published total 38, site total 41 (after tour 5). `npm run verify` will keep listing this difference; it is expected.
- **Guests in tour 5:** ეძღვნება დათის* and Kings Cross* are starred in the results and absent from the standings; no team has their score (20 / 18) for tour 5 in the published table. Kept as guests (`guest = 1`), 18.12.2026. Revisit if they turn out to be renamed teams.
- **Captain spellings (18.12.2026):** corrected from the printed standings, to be confirmed: ბერძენიშვული → ბერძენიშვილი, რობიზონ → რობინზონ, დვანიშვილი → დვალიშვილი, ქღენტი → ქიღენტი. გუგა გზობავა kept as printed.
- **Standings after tour 6 (21.12.2026), decision (owner): keep the data as is.** `npm run verify` lists these expected differences:
  - Tour 5 fill-in: the published table now gives 5 to teams that missed tour 5 (previously 3), and shows რამაიანა's tour 5 score as 5 instead of its result of 3. The site keeps the tour minimum, 3. 16 teams are 2 points lower on the site.
  - Snatch (`t-snatch`): the published table shows 14 and 11 for tours 1 and 2; the site has no results for it there (fill-ins 10 and 11). Published 47, site 43.
  - ციკოლიას SIX (`t-cikolias-six`): the published table shows 21 and 19 for tours 1 and 2; it is not in the tour 1–2 results. Published 65, site 44.
  - კატენაჩო, War Pigs, ოუშენის ექვსეული, ცივი კიტრი and სემესტრის ბოლოს გავიცინებთ are no longer in the published table; the site still lists them.
