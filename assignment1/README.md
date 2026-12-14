# 1 · Campus equipment loans
Vanshika Kapoor · 075052 | September 2026

## Reproduce the analysis

From the repository root, open mongosh connected to Atlas with read/write access. Keep credentials outside Git in a local .env. Run `load("assignment1/run.js")` in the shell. The script generates the source, checks and cleans it, creates missing collections in **bdma_vk075052**, inserts into empty collections, verifies existing records and runs the queries. It stops on mismatched data. Compare the final facet output with [results.json](results.json) from Cluster0.

[Raw data](raw.json) and [clean data](clean.json) are snapshots before insertion. The script assigns MongoDB _id from key. All records are original synthetic teaching examples for unrestricted classroom reproduction. No personal or third-party records were used. The generator starts at 75052, multiplies by 16807 modulo 2147483647 and uses the remainder modulo n for each draw(n).

## Which equipment occupied the most time?

A loan represents one completed checkout. Each day from 1 to 30 September has one checkout per asset. A draw selects morning or afternoon, then 15 + draw(106) sets the duration. Deliberate test errors are documented below.

|Collection and field|Type and rule|Meaning|
|---|---|---|
|equipment._id|string E1, E2, E3|Unique asset tag|
|equipment.kind|string Camera, Tripod, Recorder respectively|Asset category|
|loans.key and _id|string L followed by a positive integer|Unique checkout|
|loans.day|string YYYY-MM-DD, September 2026|Local checkout date|
|loans.equipment|string matching equipment._id|Borrowed asset|
|loans.slot|string AM or PM|Checkout half-day|
|loans.usage.minutes|integer 15–120|Minutes in use|

All fields are required. Many loans reference one [asset](equipment.json), so correcting a category takes one edit. The usage object belongs to just one loan and is read with it.

```json
{"_id":"E1","kind":"Camera"}
{"_id":"L1","key":"L1","day":"2026-09-01","equipment":"E1","slot":"AM","usage":{"minutes":91}}
```

## Cleaning log

|Check|Raw exceptions|Action|Remaining|
|---|---|---|---|
|Duplicate key|1, L3|Keep first identical copy|0|
|Required slot|1, L94|Exclude unknown shift|0|
|Duration type|1, L2|Convert digit string 45 to integer|0|
|Date|1, L93|Exclude 31 September|0|
|Category|1, L1|Trim and uppercase am|0|
|Duration range|1, L92|Exclude negative minutes|0|
|Reference|1, L91|Exclude absent E9|0|
|Loan key format|0|Keep valid keys|0|

95 rows less one duplicate and four invalid records leave 90. Both repaired loans remain. All three catalogue tags are distinct. The 108-minute sessions are within the two-hour booking limit.

## Query findings

The filter selects AM sessions of at least 90 minutes, three quarters of the maximum slot. Count before limiting gives **14**. Project only the loan, asset and usage. Sorting by descending duration and ascending key breaks ties consistently. L33 and L37 lasted 108 minutes each, followed by L46 at 107.

The lookup matches asset tags. Unwind turns each single match into a document before grouping by kind and sorting by total minutes.

|Asset|Loans|Minutes|
|---|---:|---:|
|Camera|30|1,972|
|Tripod|30|1,871|
|Recorder|30|1,864|

The join preserves 90 loans and 5,707 minutes. Cameras occupied 101 more minutes than tripods with equal checkout counts. Check camera turnaround between bookings first. Fixed daily counts and missing waitlist data prevent any inference about unmet demand or the need to buy equipment.

AI disclosure: ChatGPT assisted with synthetic data generation, MongoDB scripts, validation, analysis and writing.

## Query screenshots

Browser-rendered reports from the Atlas aggregation results. Each capture shows the relevant part of the pipeline alongside its output.

![Morning loan filter and count](screenshots/longAM.png)

![Equipment lookup and duration totals](screenshots/use.png)

