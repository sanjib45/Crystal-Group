-- Crystal People (Lite) - Seed Data
-- 1 Manager + 20 Employees + 3-6 months of varied monthly reviews (with gaps & empty state)
-- Idempotent: safe to re-run without duplicating rows.

insert into public.users (id, name, username, role, department) values
  ('mgr-01', 'Priya Nair', 'priya.nair', 'manager', 'Operations Leadership'),
  ('emp-01', 'Aarav Mehta', 'aarav.mehta', 'employee', 'Cold Chain Ops'),
  ('emp-02', 'Rohan Kulkarni', 'rohan.kulkarni', 'employee', 'Logistics'),
  ('emp-03', 'Sneha Iyer', 'sneha.iyer', 'employee', 'Quality Assurance'),
  ('emp-04', 'Vikram Joshi', 'vikram.joshi', 'employee', 'Engineering'),
  ('emp-05', 'Ananya Verma', 'ananya.verma', 'employee', 'Cold Chain Ops'),
  ('emp-06', 'Kabir Sharma', 'kabir.sharma', 'employee', 'Fleet & Maintenance'),
  ('emp-07', 'Meera Pillai', 'meera.pillai', 'employee', 'Quality Assurance'),
  ('emp-08', 'Arjun Reddy', 'arjun.reddy', 'employee', 'Logistics'),
  ('emp-09', 'Divya Menon', 'divya.menon', 'employee', 'Engineering'),
  ('emp-10', 'Siddharth Rao', 'siddharth.rao', 'employee', 'Fleet & Maintenance'),
  ('emp-11', 'Neha Kapoor', 'neha.kapoor', 'employee', 'Cold Chain Ops'),
  ('emp-12', 'Karan Malhotra', 'karan.malhotra', 'employee', 'Logistics'),
  ('emp-13', 'Pooja Deshmukh', 'pooja.deshmukh', 'employee', 'Quality Assurance'),
  ('emp-14', 'Aditya Bansal', 'aditya.bansal', 'employee', 'Engineering'),
  ('emp-15', 'Ishita Chatterjee', 'ishita.chatterjee', 'employee', 'Cold Chain Ops'),
  ('emp-16', 'Nikhil Tiwari', 'nikhil.tiwari', 'employee', 'Fleet & Maintenance'),
  ('emp-17', 'Ritu Saxena', 'ritu.saxena', 'employee', 'Quality Assurance'),
  ('emp-18', 'Varun Khanna', 'varun.khanna', 'employee', 'Logistics'),
  ('emp-19', 'Tanvi Gokhale', 'tanvi.gokhale', 'employee', 'Engineering'),
  ('emp-20', 'Harsh Vardhan', 'harsh.vardhan', 'employee', 'Cold Chain Ops')
on conflict (id) do nothing;

-- Reviews (all reviewer_id = 'mgr-01', review_month always 1st of month)
-- Current month (2026-12-01) is reviewed only for emp-01..emp-03 so manager sees pending badges.
-- emp-20 intentionally has 0 reviews to exercise the Employee Dashboard empty state.
insert into public.reviews (
  employee_id, reviewer_id, review_month, output_quality, attendance, teamwork, comment, created_at
) values
  -- emp-01 (Aarav Mehta): Clear IMPROVING trend (6 reviews, includes Dec 2026)
  ('emp-01', 'mgr-01', '2026-07-01', 2, 3, 3, 'Needed closer supervision on temperature log handoffs; missed two morning shift check-ins.', '2026-07-31T10:00:00Z'),
  ('emp-01', 'mgr-01', '2026-08-01', 3, 3, 4, 'Much better coordination with the dispatch team, though cold-room checklist accuracy still needs consistency.', '2026-08-31T10:00:00Z'),
  ('emp-01', 'mgr-01', '2026-09-01', 3, 4, 4, 'Zero missed check-ins this month and proactively flagged a sensor drift before it impacted inventory.', '2026-09-30T10:00:00Z'),
  ('emp-01', 'mgr-01', '2026-10-01', 4, 4, 5, 'Mentored two junior operators on pallet staging and cut loading turnaround time by 12%.', '2026-10-31T10:00:00Z'),
  ('emp-01', 'mgr-01', '2026-11-01', 5, 5, 5, 'Top performer in Cold Chain Ops this month; zero defects and strong cross-shift leadership.', '2026-11-30T10:00:00Z'),
  ('emp-01', 'mgr-01', '2026-12-01', 5, 5, 5, 'Sustained excellence through peak holiday dispatch volume; ready for shift-lead responsibilities.', '2026-12-15T10:00:00Z'),

  -- emp-02 (Rohan Kulkarni): Clear DECLINING trend (5 reviews, gap in Sep, includes Dec 2026)
  ('emp-02', 'mgr-01', '2026-07-01', 5, 5, 4, 'Consistently hit every route SLA and kept dispatch documentation spotless.', '2026-07-31T10:00:00Z'),
  ('emp-02', 'mgr-01', '2026-08-01', 4, 4, 4, 'Solid output overall, though two late arrivals slowed down the early morning dock briefing.', '2026-08-31T10:00:00Z'),
  -- Gap in 2026-09-01 for backfill testing
  ('emp-02', 'mgr-01', '2026-10-01', 3, 3, 3, 'Route exception reports were submitted late twice; communication with warehouse leads felt rushed.', '2026-10-31T10:00:00Z'),
  ('emp-02', 'mgr-01', '2026-11-01', 3, 2, 2, 'Three unplanned absences and friction during handoffs; need a focused 1:1 on workload and attendance.', '2026-11-30T10:00:00Z'),
  ('emp-02', 'mgr-01', '2026-12-01', 2, 2, 2, 'Missed two critical cold-chain manifest checks; immediate coaching plan required this month.', '2026-12-15T10:00:00Z'),

  -- emp-03 (Sneha Iyer): FLAT steady high performer (5 reviews, includes Dec 2026)
  ('emp-03', 'mgr-01', '2026-08-01', 4, 5, 4, 'Reliable QA audits with thorough calibration records and punctual attendance.', '2026-08-31T10:00:00Z'),
  ('emp-03', 'mgr-01', '2026-09-01', 4, 5, 4, 'Maintained steady audit throughput and helped operations close two compliance findings.', '2026-09-30T10:00:00Z'),
  ('emp-03', 'mgr-01', '2026-10-01', 4, 5, 4, 'Consistent quality across all weekly batch inspections; dependable team presence.', '2026-10-31T10:00:00Z'),
  ('emp-03', 'mgr-01', '2026-11-01', 4, 5, 4, 'Zero missed shifts and accurate SOP documentation throughout November.', '2026-11-30T10:00:00Z'),
  ('emp-03', 'mgr-01', '2026-12-01', 4, 5, 4, 'Steady anchor on the QA floor; could take on more peer-review coaching next quarter.', '2026-12-15T10:00:00Z'),

  -- emp-04 (Vikram Joshi): MIXED / recovery trend (4 reviews, gap in Sep)
  ('emp-04', 'mgr-01', '2026-07-01', 4, 4, 3, 'Delivered telemetry dashboard updates on time, though PR reviews took longer than agreed.', '2026-07-31T10:00:00Z'),
  ('emp-04', 'mgr-01', '2026-08-01', 2, 4, 3, 'Alerting script shipped with an unhandled edge case that caused noisy overnight pages.', '2026-08-31T10:00:00Z'),
  ('emp-04', 'mgr-01', '2026-10-01', 4, 4, 4, 'Rebuilt the sensor retry queue with proper unit tests and paired well with QA.', '2026-10-31T10:00:00Z'),
  ('emp-04', 'mgr-01', '2026-11-01', 5, 4, 5, 'Excellent root-cause writeup and smooth rollout of the chiller monitoring patch.', '2026-11-30T10:00:00Z'),

  -- emp-05 (Ananya Verma): IMPROVING trend (4 reviews)
  ('emp-05', 'mgr-01', '2026-08-01', 3, 3, 3, 'Still learning cold-storage zoning rules; occasional hesitation during peak receiving hours.', '2026-08-31T10:00:00Z'),
  ('emp-05', 'mgr-01', '2026-09-01', 3, 4, 4, 'Improved punctuality and started double-checking dock seals with the night crew.', '2026-09-30T10:00:00Z'),
  ('emp-05', 'mgr-01', '2026-10-01', 4, 4, 4, 'Handled urgent pharma shipment staging smoothly without supervisor intervention.', '2026-10-31T10:00:00Z'),
  ('emp-05', 'mgr-01', '2026-11-01', 4, 5, 5, 'Perfect attendance and great attitude helping newer teammates during shift overlaps.', '2026-11-30T10:00:00Z'),

  -- emp-06 (Kabir Sharma): DECLINING attendance (4 reviews)
  ('emp-06', 'mgr-01', '2026-08-01', 4, 4, 4, 'Completed all preventive reefer inspections ahead of schedule.', '2026-08-31T10:00:00Z'),
  ('emp-06', 'mgr-01', '2026-09-01', 4, 3, 4, 'Strong mechanical troubleshooting, but two late starts delayed morning bay assignments.', '2026-09-30T10:00:00Z'),
  ('emp-06', 'mgr-01', '2026-10-01', 3, 2, 3, 'Repeated tardiness impacted fleet readiness; maintenance logs were rushed.', '2026-10-31T10:00:00Z'),
  ('emp-06', 'mgr-01', '2026-11-01', 3, 2, 3, 'Quality remains acceptable when on site, but attendance must stabilize in December.', '2026-11-30T10:00:00Z'),

  -- emp-07 (Meera Pillai): FLAT steady (3 reviews, gap in Oct)
  ('emp-07', 'mgr-01', '2026-08-01', 4, 4, 5, 'Great cross-team communicator; kept supplier quality scorecards up to date.', '2026-08-31T10:00:00Z'),
  ('emp-07', 'mgr-01', '2026-09-01', 4, 4, 5, 'Consistent audit follow-through and constructive feedback during weekly QA huddles.', '2026-09-30T10:00:00Z'),
  ('emp-07', 'mgr-01', '2026-11-01', 4, 4, 5, 'Maintained high collaboration standards and closed all Q4 supplier CAPAs on time.', '2026-11-30T10:00:00Z'),

  -- emp-08 (Arjun Reddy): MIXED (4 reviews)
  ('emp-08', 'mgr-01', '2026-08-01', 3, 5, 3, 'Always on time, though load-planning spreadsheets had minor weight-distribution errors.', '2026-08-31T10:00:00Z'),
  ('emp-08', 'mgr-01', '2026-09-01', 4, 5, 3, 'Accuracy improved significantly after adopting the new checklist; still works mostly in a silo.', '2026-09-30T10:00:00Z'),
  ('emp-08', 'mgr-01', '2026-10-01', 4, 4, 4, 'Started sharing route-delay updates proactively in the team channel.', '2026-10-31T10:00:00Z'),
  ('emp-08', 'mgr-01', '2026-11-01', 4, 5, 4, 'Strong month overall with reliable dispatch coordination.', '2026-11-30T10:00:00Z'),

  -- emp-09 (Divya Menon): IMPROVING (4 reviews)
  ('emp-09', 'mgr-01', '2026-08-01', 3, 4, 3, 'Good backend fundamentals, but API documentation lagged behind code merges.', '2026-08-31T10:00:00Z'),
  ('emp-09', 'mgr-01', '2026-09-01', 4, 4, 4, 'Improved sprint estimation and documented all webhook payloads clearly.', '2026-09-30T10:00:00Z'),
  ('emp-09', 'mgr-01', '2026-10-01', 4, 5, 4, 'Zero missed standups and fast turnaround on cold-chain gateway bugfixes.', '2026-10-31T10:00:00Z'),
  ('emp-09', 'mgr-01', '2026-11-01', 5, 5, 5, 'Led the database indexing optimization that cut report load times in half.', '2026-11-30T10:00:00Z'),

  -- emp-10 (Siddharth Rao): DECLINING (3 reviews)
  ('emp-10', 'mgr-01', '2026-09-01', 4, 4, 4, 'Solid diagnostic work on compressor units and helpful with apprentice technicians.', '2026-09-30T10:00:00Z'),
  ('emp-10', 'mgr-01', '2026-10-01', 3, 4, 3, 'Two repair tickets reopened due to skipped pressure-test signoffs.', '2026-10-31T10:00:00Z'),
  ('emp-10', 'mgr-01', '2026-11-01', 2, 3, 3, 'Missed parts-inventory cutoff twice; needs closer adherence to repair verification steps.', '2026-11-30T10:00:00Z'),

  -- emp-11 (Neha Kapoor): FLAT mid-tier (4 reviews)
  ('emp-11', 'mgr-01', '2026-08-01', 3, 4, 4, 'Completes assigned cold-room counts reliably; rarely volunteers for process improvements.', '2026-08-31T10:00:00Z'),
  ('emp-11', 'mgr-01', '2026-09-01', 3, 4, 4, 'Steady shift performance and friendly collaboration with dock staff.', '2026-09-30T10:00:00Z'),
  ('emp-11', 'mgr-01', '2026-10-01', 3, 4, 4, 'Consistent attendance and zero safety incidents.', '2026-10-31T10:00:00Z'),
  ('emp-11', 'mgr-01', '2026-11-01', 3, 4, 4, 'Reliable execution of routine tasks; encouraged to shadow senior leads next month.', '2026-11-30T10:00:00Z'),

  -- emp-12 (Karan Malhotra): MIXED (3 reviews, gap in Oct)
  ('emp-12', 'mgr-01', '2026-08-01', 4, 3, 4, 'Strong carrier negotiation skills, though morning check-ins were inconsistent.', '2026-08-31T10:00:00Z'),
  ('emp-12', 'mgr-01', '2026-09-01', 4, 4, 4, 'Punctuality improved and managed last-minute lane reroutes smoothly.', '2026-09-30T10:00:00Z'),
  ('emp-12', 'mgr-01', '2026-11-01', 3, 4, 4, 'One customs paperwork delay slipped through; good teamwork resolving it quickly.', '2026-11-30T10:00:00Z'),

  -- emp-13 (Pooja Deshmukh): IMPROVING (3 reviews)
  ('emp-13', 'mgr-01', '2026-09-01', 3, 4, 4, 'Thorough lab sampling, though deviation writeups needed two rounds of edits.', '2026-09-30T10:00:00Z'),
  ('emp-13', 'mgr-01', '2026-10-01', 4, 5, 4, 'Clean documentation on first pass and perfect attendance all month.', '2026-10-31T10:00:00Z'),
  ('emp-13', 'mgr-01', '2026-11-01', 5, 5, 5, 'Caught a packaging seal defect early and coordinated seamlessly with operations.', '2026-11-30T10:00:00Z'),

  -- emp-14 (Aditya Bansal): DECLINING teamwork (3 reviews)
  ('emp-14', 'mgr-01', '2026-09-01', 5, 4, 4, 'Fast feature delivery and clean TypeScript code across the tracking portal.', '2026-09-30T10:00:00Z'),
  ('emp-14', 'mgr-01', '2026-10-01', 4, 4, 3, 'Good technical output, but skipped two design reviews and pushed changes without heads-up.', '2026-10-31T10:00:00Z'),
  ('emp-14', 'mgr-01', '2026-11-01', 4, 3, 2, 'Code quality remains solid, yet communication friction with product and QA slowed release.', '2026-11-30T10:00:00Z'),

  -- emp-15 (Ishita Chatterjee): FLAT high (3 reviews)
  ('emp-15', 'mgr-01', '2026-09-01', 5, 5, 5, 'Exemplary cold-chain compliance and calm leadership during power-backup drill.', '2026-09-30T10:00:00Z'),
  ('emp-15', 'mgr-01', '2026-10-01', 5, 5, 5, 'Maintained 100% temperature-excursion response SLA and coached new hires.', '2026-10-31T10:00:00Z'),
  ('emp-15', 'mgr-01', '2026-11-01', 5, 5, 5, 'Benchmark performance across output, attendance, and teamwork.', '2026-11-30T10:00:00Z'),

  -- emp-16 (Nikhil Tiwari): MIXED (3 reviews)
  ('emp-16', 'mgr-01', '2026-09-01', 3, 3, 4, 'Helpful in the workshop, though brake-inspection checklists were incomplete once.', '2026-09-30T10:00:00Z'),
  ('emp-16', 'mgr-01', '2026-10-01', 4, 3, 4, 'Repair quality improved; still working on consistent morning arrival times.', '2026-10-31T10:00:00Z'),
  ('emp-16', 'mgr-01', '2026-11-01', 4, 4, 4, 'Strong turnaround on winterization servicing across 14 refrigerated vans.', '2026-11-30T10:00:00Z'),

  -- emp-17 (Ritu Saxena): IMPROVING (3 reviews)
  ('emp-17', 'mgr-01', '2026-09-01', 2, 4, 3, 'Struggled with root-cause categorization during initial QA onboarding.', '2026-09-30T10:00:00Z'),
  ('emp-17', 'mgr-01', '2026-10-01', 3, 4, 4, 'Good progress after pairing with Sneha on audit templates.', '2026-10-31T10:00:00Z'),
  ('emp-17', 'mgr-01', '2026-11-01', 4, 5, 4, 'Independently completed 18 batch release checks with zero rework.', '2026-11-30T10:00:00Z'),

  -- emp-18 (Varun Khanna): FLAT (3 reviews)
  ('emp-18', 'mgr-01', '2026-09-01', 4, 4, 4, 'Dependable hub coordinator; kept interstate manifest handoffs smooth.', '2026-09-30T10:00:00Z'),
  ('emp-18', 'mgr-01', '2026-10-01', 4, 4, 4, 'Steady performance and clear end-of-day shift notes.', '2026-10-31T10:00:00Z'),
  ('emp-18', 'mgr-01', '2026-11-01', 4, 4, 4, 'Consistent execution with no escalations.', '2026-11-30T10:00:00Z'),

  -- emp-19 (Tanvi Gokhale): MIXED / recent (3 reviews)
  ('emp-19', 'mgr-01', '2026-09-01', 4, 5, 4, 'Quickly picked up the IoT ingestion pipeline and delivered clean unit tests.', '2026-09-30T10:00:00Z'),
  ('emp-19', 'mgr-01', '2026-10-01', 3, 5, 4, 'Underestimated migration effort for legacy sensor data; communicated delay early.', '2026-10-31T10:00:00Z'),
  ('emp-19', 'mgr-01', '2026-11-01', 4, 5, 5, 'Completed migration cleanly and ran a helpful knowledge-sharing session.', '2026-11-30T10:00:00Z')
on conflict (employee_id, review_month) do nothing;
