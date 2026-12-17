# Exam access codes and timed attempts

## Database setup

Run `migrations/20261217_exam_access_codes.sql` in the Supabase SQL editor. It adds codes to existing exams and creates an authenticated RPC that returns an exam only when a student supplies its code.

New exams receive a code when an administrator creates them. The admin exam list displays each code; share it with the students who should take that exam. The exam must be published before its code will work.

## Required Edge Function updates

The deployed `start-exam` and `submit-exam` functions are not included in this repository. Update and deploy them before using this flow with real exams:

1. In `start-exam`, require an authenticated student, verify `accessCode` against the requested published exam, and reject a missing or incorrect code. Create or resume the student's attempt and return its trusted server `startedAt` timestamp along with the existing `exam`, `attemptId`, and `questions` response fields.
2. In `submit-exam`, calculate the deadline from the stored attempt start time plus the exam duration. Reject submissions after the deadline or finalize them as timed out. Do not rely on the browser timer for enforcement.
3. Ensure an attempt cannot be restarted to reset its timer. Keep the correct answers server-side and preserve the existing result marking behavior.

The browser displays the countdown and submits automatically at zero. Server enforcement is required because a browser clock can be changed or bypassed.
