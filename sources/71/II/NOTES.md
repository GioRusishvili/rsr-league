# Notes on differences with the published tables (71 / II League)

- **ოუშენის ექვსეული (`t-oushenis-ekvseuli`), tour 5 (13.12.2026):** the published standings show a non-italic `0`, but the team is not in the tour 5 results. Decision (owner, 18.12.2026): keep the missed-tour rule, i.e. the tour minimum (3). Published total 38, site total 41 (after tour 5). `npm run verify` will keep listing this difference; it is expected.
- **Guests in tour 5:** ეძღვნება დათის* and Kings Cross* are starred in the results and absent from the standings; no team has their score (20 / 18) for tour 5 in the published table. Kept as guests (`guest = 1`), 18.12.2026. Revisit if they turn out to be renamed teams.
- **Captain spellings (18.12.2026):** corrected from the printed standings, to be confirmed: ბერძენიშვული → ბერძენიშვილი, რობიზონ → რობინზონ, დვანიშვილი → დვალიშვილი, ქღენტი → ქიღენტი. გუგა გზობავა kept as printed.
