# ByteTrail · SQL Practice proposal

This is a plan for the next phase. The live SQL section currently covers guided learning and interview revision. The proposed problem bank uses fresh schemas and independent prompts. It will have its own progress, filters and history.

## What a learner sees

Open SQL and choose Learn or Practice. Practice offers difficulty, topic, completion, bookmarked and recommended filters. Each problem has a short requirement, keys and sample rows, output columns, duplicate and NULL rules, tie policy, optional ordering and a link to the closest lesson. Define the unit of a result row explicitly where ambiguity could affect grading. A learner can reveal hints or review an alternative solution after an attempt.

Reuse the SQL editor, table preview, history, sample Run, multi-dataset Submit and row comparison. Keep lesson completion separate from solved problems. Carry the selected filters back from a lesson. Offer an untimed default and later an optional 20-minute interview round with no automatic submission. A blank SQL playground can follow the bank.

## Suggested bank

Start with eight trial problems. Expand to 50 after checking that the feedback is useful. The proposed difficulty balance matches the backend catalog.

| Family | Easy | Medium | Hard | Example |
| --- | ---: | ---: | ---: | --- |
| Selection and dates | 6 | 2 | 0 | Find deliveries inside a reporting window |
| Grouping and conditional totals | 4 | 3 | 1 | Reconcile a refund ledger |
| Joins and missing data | 5 | 4 | 1 | Retain branches with no pickups |
| Subqueries, sets and CTEs | 2 | 4 | 2 | Find repeat customers across channels |
| Windows and time series | 1 | 4 | 4 | Measure consecutive shipping days |
| Backend writes and performance | 2 | 3 | 2 | Apply an inventory adjustment once |
| **Total** | **20** | **20** | **10** | |

Easy asks for one main operation. Medium combines two or more and requires a deliberate decision about missing or repeated data. Hard requires reasoning about multiple stages, first and last events, ties, state changes or access paths. Validate difficulty with actual attempts.

## First eight problems

| ID | Level | Requirement | Case that distinguishes a weak answer | Review |
| --- | --- | --- | --- | --- |
| Q01 | Easy | From deliveries(id, arrived_at), return id for arrivals in March 2025 UTC, ascending. Values are ISO timestamps. | Exactly midnight April 1 is excluded. | [Dates](http://127.0.0.1:5173/#/sql/S04.3) |
| Q02 | Easy | From parcels(id, zone, scanned_at), return zone and unscanned count as waiting for zones with pending parcels. | A blank scan string is distinct from NULL. | [Missing values](http://127.0.0.1:5173/#/sql/S02.3) |
| Q03 | Easy | From books(id, category, price), return category and maximum known price as peak. | A category with only NULL prices remains present. | [Grouping](http://127.0.0.1:5173/#/sql/S05.2) |
| Q04 | Medium | From branches(id, name) and pickups(id, branch_id, state), return every branch id and completed count as collected. | Two branches share a name. One has cancellations only. | [Outer joins](http://127.0.0.1:5173/#/sql/S06.3) |
| Q05 | Medium | From rentals(id, member_id, returned_at), return member_id for members with a completed rental and no outstanding rentals. | A member has one completed and one active rental. | [Existence](http://127.0.0.1:5173/#/sql/S08.2) |
| Q06 | Medium | From readings(id, sensor_id, recorded_at, value), return sensor_id and value for the latest reading. Highest id wins a timestamp tie. | An older reading has the highest id. | [Top N](http://127.0.0.1:5173/#/sql/S11.3) |
| Q07 | Hard | From shipments(id, warehouse_id, ship_day), return warehouse_id, start_day and days for the longest consecutive shipping streak per warehouse. Earliest start wins ties. | Duplicate same-day dispatches and a month boundary. | [Streaks](http://127.0.0.1:5173/#/sql/S12.3) |
| Q08 | Hard | From invoices(id), charges(id, invoice_id, cents) and credits(id, invoice_id, cents), return the two largest distinct positive balances including ties as id and balance. Sort balance descending then id ascending. | Two equal charges and three credits on one invoice expose multiplied sums and mistaken DISTINCT. | [Correct totals](http://127.0.0.1:5173/#/sql/S07.3) |

## Implementation sequence

1. Define versioned problem records, example tables, output rules and tags. Seed Q01, Q04 and Q08 first to exercise all difficulties.
2. Add a dedicated practice catalog and workspace. Reuse the SQL execution service with a separate ID namespace. Keep answer keys and additional datasets out of the learner response. The current repository is public, so source fixtures are inspectable.
3. Test each problem with two independently written valid queries and at least three plausible mistakes. Check repeated rows, empty data, missing values, changed IDs, ties and boundaries. Reset every database. Check saved state separately from query output for write problems.
4. Add the other five pilot problems, bookmarks, notes, linked revision and an accessible comparison of missing and additional rows.
5. Observe learners solving one problem per level. Record which diagnostic helped them correct a query, whether they could explain it and whether they needed the solution. Review ambiguous grading before adding the remaining 42.
6. Publish in batches. Keep weekly automation, public submissions and a standalone playground out of this first milestone.
