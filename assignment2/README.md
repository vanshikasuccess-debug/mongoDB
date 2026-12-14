# 2 · Bakery production planning
Vanshika Kapoor · 075052 | September 2026

## Reproduce the analysis

From the repository root, open mongosh connected to Atlas with read/write access. Keep credentials outside Git in a local .env. Run `load("assignment2/run.js")` in the shell. The script generates the source, checks and cleans it, creates missing collections in **bdma_vk075052**, inserts into empty collections, verifies existing records and runs the queries. It stops on mismatched data. Compare the final facet output with [results.json](results.json) from Cluster0.

[Raw data](raw.json) and [clean data](clean.json) are snapshots before insertion. The script assigns MongoDB _id from key. All records are original synthetic teaching examples for unrestricted classroom reproduction. No personal or third-party records were used. The generator starts at 75052, multiplies by 16807 modulo 2147483647 and uses the remainder modulo n for each draw(n).

## Source and model

One document covers one product at one simulated bakery on one trading day. For each of 30 days and three products, production equals 30 + draw(21). Simulated demand starts at 42 buns, 27 muffins or 35 loaves plus draw(21) minus 10. Sales are capped at production. The baseline differences are assumptions built into the simulation.

|Field|Type and allowed values|Meaning|
|---|---|---|
|key and _id|string day/product|Unique product-day|
|day|string YYYY-MM-DD in September 2026|Trading date|
|product|string Bun, Muffin or Loaf|Product line|
|baked|integer 30–50|Units produced|
|sold|integer 0 through baked|Units sold|
|price|integer 30, 60 or 80 respectively|INR per unit|

All fields are mandatory. Production and sales share the same key, so keeping them together avoids a join. Product repeats across dates. The day's price stays with that observation. There are no external references.

## Validation

Both passes found zero duplicate or malformed keys, missing values, numeric type errors, invalid dates, category variants, price mismatches, impossible volumes or sales above production. All 90 rows remained, covering 30 distinct dates per product. Selling every unit is possible and was retained. The script checks each product against source rows independently.

## 1. Where should the production manager reduce the first batch?

Use all September product-days. Filter day first, then group by product and sum baked, sold and their difference. Rank by total unsold units to target physical surplus. Divide total surplus by total production for a volume-weighted percentage.

|Product|Baked|Sold|Left|Left %|
|---|---:|---:|---:|---:|
|Muffin|1,211|793|418|34.52|
|Loaf|1,253|1,053|200|15.96|
|Bun|1,231|1,185|46|3.74|

**418 of 664** unsold units were muffins, roughly 14 per day. Pilot five fewer muffins in the first batch and keep a small refill option. Compare leftovers and sell-through on matched weekdays. Unsold units may be donated or carried over. Cost and disposal data are absent, so surplus cannot establish financial loss.

## 2. Which product should the store supervisor monitor for replenishment?

Across the same month, count days when sold equals baked for each product. Group before filtering so the denominator includes days with leftovers. Require 25 of 30 trading days so missing nearly a week disqualifies a product and one day changes the rate by at most four percentage points. Divide full sell-through days by eligible observed days, multiply by 100 and sort descending.

|Product|Full sell-through days|Observed days|Rate|
|---|---:|---:|---:|
|Bun|21|30|70.00%|
|Loaf|9|30|30.00%|
|Muffin|2|30|6.67%|

Buns finished with zero stock on 12 more days than loaves. Log the time of the last bun sale and customer requests after that sale before scheduling a second batch. Selling the last bun at closing could indicate an ideal batch size. Daily counts cannot measure lost sales.

## Reconciliation

The 90 source rows give 3,695 baked minus 3,031 sold = 664 left. Product totals agree. The second query covers the same 90 product-days and finds 32 with no units left. Multiple products may sell through on the same date. Both recommendations are simulation exercises.

AI disclosure: ChatGPT assisted with synthetic data generation, MongoDB scripts, validation, analysis and writing.

## Query screenshots

Browser-rendered reports from the Atlas aggregation results. Each capture shows the relevant part of the pipeline alongside its output.

![Product surplus](screenshots/surplus.png)

![Full sell-through rates](screenshots/availability.png)

