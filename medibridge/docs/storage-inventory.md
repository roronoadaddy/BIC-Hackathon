# Storage inventory before migration at a0e64ab

## Browser persistence, authentication and caches

- `app/(auth)/set-password/page.js` — 2, 10
- `app/admin/analytics/analytics-view.js` — 184, 327
- `app/api/admin/doctors/route.js` — 27, 68, 253, 285
- `app/api/ai/recovery-summary/route.js` — 7, 56
- `app/api/doctor/avatar/route.js` — 32, 106
- `app/auth/callback/route.js` — 52, 53
- `app/auth/confirm/route.js` — 9, 24
- `app/demo/doctor/profile/page.js` — 19
- `app/demo/patient/profile/page.js` — 18
- `components/layouts/app-shell.js` — 75, 81
- `components/personalization/theme-provider.js` — 5, 10, 13, 15, 16, 29, 30, 51, 52, 54
- `components/personalization/theme.js` — 1, 2
- `components/providers/portal-store.js` — 85, 651
- `components/shared/auth-form.js` — 31, 73, 97
- `components/shared/password-recovery-form.js` — 24
- `components/shared/password-update-form.js` — 43
- `components/ui/landing-page.js` — 254, 262
- `features/profile/profile-details.js` — 18, 56, 65, 76
- `features/profile/profile-form.js` — 38, 92, 95
- `lib/ai/document-handler.js` — 11, 56
- `lib/ai/recovery-routing.js` — 42
- `lib/booking-server.js` — 22, 94
- `lib/supabase/admin.js` — 19
- `lib/supabase/client.js` — 3, 9
- `lib/supabase/server.js` — 1, 2, 7, 9, 10, 12, 14, 15, 16
- `lib/visit.js` — 81
- `next.config.mjs` — 7
- `proxy.js` — 2, 36, 37, 39, 41, 42, 43, 46, 47, 55

## Database, Storage and network boundaries

- `app/(auth)/set-password/page.js` — 17
- `app/admin/doctors/doctor-list.js` — 47
- `app/api/admin/doctors/route.js` — 37, 57, 181, 201, 233, 284, 307, 350, 351
- `app/api/ai/recovery-summary/route.js` — 65, 77, 89
- `app/api/doctor/avatar/route.js` — 18, 42, 90, 103, 104, 116
- `app/doctor/patients/[id]/page.js` — 11
- `app/patient/find-doctors/[id]/book/page.js` — 11
- `app/patient/find-doctors/[id]/page.js` — 12
- `components/providers/portal-store.js` — 101, 103, 105, 106, 107, 110, 113, 145, 146, 302, 331, 359, 398, 435, 472, 512, 539, 574, 605, 631, 633
- `components/ui/dr-setu-chat.jsx` — 41
- `components/ui/landing-page.js` — 245
- `components/ui/public-doctor-directory.js` — 35, 39
- `features/profile/profile-form.js` — 63
- `features/recovery/recovery-view.js` — 103
- `features/reports/document-workspace.js` — 85, 123
- `lib/ai/explain.js` — 52
- `lib/ai/recovery-routing.js` — 35
- `lib/booking-server.js` — 73, 100, 105, 134
- `lib/visit.js` — 79
- `proxy.js` — 66

## Transient view state, forms, memoization and lookups

- `app/admin/analytics/analytics-view.js` — 45, 111, 367, 368, 369, 371
- `app/admin/doctors/doctor-list.js` — 27, 28, 29, 30
- `app/admin/users/user-list.js` — 123, 124, 125
- `app/api/admin/doctors/route.js` — 150
- `app/auth/callback/route.js` — 4
- `app/demo/doctor/profile/page.js` — 11, 12
- `app/demo/patient/page.js` — 11, 12
- `app/demo/patient/profile/page.js` — 10, 11
- `components/demo/demo-shell.js` — 15, 16
- `components/layouts/app-shell.js` — 53, 54, 55, 56, 57, 58
- `components/personalization/personalization-panel.js` — 11
- `components/personalization/theme-provider.js` — 7, 10, 90, 91, 106
- `components/providers/portal-store.js` — 26, 29, 67, 68, 69, 70, 71, 72, 80, 81, 83, 184, 185, 189, 214
- `components/shared/auth-form.js` — 18, 21
- `components/shared/password-recovery-form.js` — 9, 10
- `components/shared/password-update-form.js` — 14, 17, 18
- `components/shared/sign-out-button.js` — 13, 15, 16, 17
- `components/shared/visit-details.js` — 58, 59, 60, 61
- `components/ui/dr-setu-chat.jsx` — 14, 15, 16, 17, 18, 19, 25, 31
- `components/ui/landing-page.js` — 182, 183, 184
- `components/ui/mascot.jsx` — 9, 68, 78, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 194, 195, 196, 197, 199, 209
- `components/ui/public-doctor-directory.js` — 24, 25, 26, 27, 66, 125
- `features/appointments/appointments-view.js` — 12
- `features/doctors/book-appointment.js` — 22, 23, 24, 25, 26, 127, 128, 169, 170, 171
- `features/doctors/doctor-profile.js` — 16
- `features/doctors/doctor-search.js` — 13
- `features/emergency/emergency-demo.js` — 73
- `features/profile/profile-details.js` — 44, 45, 46, 47
- `features/profile/profile-form.js` — 30, 31, 32
- `features/recovery/recovery-view.js` — 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 243
- `features/reports/document-explanation.js` — 121, 122
- `features/reports/document-workspace.js` — 29, 30, 33, 34, 35, 36, 37, 38, 39, 177
- `lib/ai/recovery-routing.js` — 6
- `lib/ai/recovery.js` — 149
- `lib/booking-server.js` — 10
- `lib/doctor-avatars.js` — 5
- `proxy.js` — 19

## SQL statements and definitions

- `README.md` — 94
- `TASKS.md` — 15
- `supabase/README.md` — 18, 99, 145
- `supabase/ai_logs/recovery_review.sql` — 5, 6
- `supabase/check_doctor_onboarding.sql` — 7, 8, 17, 25, 33, 48, 58, 67, 70, 81, 91, 100, 112, 115, 125, 128, 137, 145, 147, 153, 159, 173, 174, 180, 185, 192, 197, 202, 212
- `supabase/check_remaining_migrations.sql` — 4, 7, 12, 18, 46, 49, 56, 62
- `supabase/checks.sql` — 22, 24, 32, 40, 48, 57, 58, 73, 79, 80, 84, 85, 86, 98, 106, 120, 128, 133, 134, 136, 137, 148, 152, 153, 155, 166, 167, 168, 178, 179, 191, 194, 195, 199, 212, 215, 216, 220, 234, 241, 247, 248, 250, 252, 254, 267, 268, 281, 288, 293, 294, 296, 298, 309, 310, 320, 323, 324, 333, 343, 349, 350, 354, 357, 359, 372, 377, 380, 389, 390, 406, 414, 418, 419, 423, 433, 439, 440, 444, 451, 456, 457, 465, 466, 475, 476, 484, 485, 495, 500, 501, 510, 526, 533, 542, 553, 563, 566, 569, 581, 593, 595
- `supabase/diagnose_workspace_schema.sql` — 6, 14, 18, 25, 30, 40, 46
- `supabase/migrations/20270101000000_create_profiles.sql` — 1, 7, 9, 15, 20, 22, 24, 30, 31, 38, 41
- `supabase/migrations/20270102000000_workspace_schema.sql` — 14, 18, 19, 21, 26, 34, 35, 41, 47, 48, 59, 60, 66, 76, 80, 86, 91, 93, 94, 96, 102, 108, 110, 116, 120, 122, 128, 129, 135, 149, 159, 160, 168, 169, 173, 179, 187, 191, 194, 197, 199, 205, 213, 217, 224, 229, 231, 236, 238, 239, 241, 245, 254, 270, 278, 293, 296, 302, 312, 315, 317, 325, 331, 335, 337, 342, 344, 350, 351
- `supabase/migrations/20270103000000_emergency_requests.sql` — 4, 5, 7, 11, 20, 23, 25, 32, 39, 43, 46, 53, 59, 66, 72, 78, 80, 87, 88, 89, 91, 96, 107, 109, 112
- `supabase/migrations/20270103001000_doctor_approval.sql` — 4, 7, 14, 15, 22, 23, 25, 28, 38, 41, 51, 59, 65, 71, 77, 85, 86
- `supabase/migrations/20270104000000_admin_patient_privacy_public_doctors.sql` — 4, 11, 18, 19, 28, 29, 31, 48, 71, 72, 76, 77, 78, 79, 81, 87, 93, 99, 100, 101, 102, 103, 105, 107, 109, 111, 113, 115, 118, 124, 134, 135, 137, 139, 140, 144, 146, 148, 150, 152, 155, 161, 171, 175, 178, 183, 190, 195, 196, 197, 201, 208, 211, 215, 220, 227, 228, 230, 240, 241, 253, 254, 258, 267, 281, 291, 302, 307, 312, 326, 327, 331, 344, 346, 362, 375, 384, 386, 389, 395, 397, 409, 417, 418, 420, 426, 438, 445, 456, 464, 465, 469, 471, 473, 475, 477, 479, 482, 489, 494, 501, 506, 512, 516, 520, 525, 533, 537, 541, 546, 554, 558, 562, 567, 568, 569, 571, 573, 575, 577, 579, 582, 589, 594, 600, 604, 607, 612, 619, 623, 626, 631, 638, 643, 644, 646, 655, 671, 682
- `supabase/migrations/20270105000000_admin_doctor_invites_and_avatars.sql` — 4, 9, 32, 39, 45, 46, 48, 71, 100, 123, 135, 147, 182, 185, 186, 188, 195, 198, 204, 213, 227, 242, 253, 258, 266, 267, 270, 272, 292, 318, 319, 321, 322, 324
- `supabase/migrations/20270106000000_require_complete_doctor_approval.sql` — 4, 10, 22, 29, 42, 50, 51
- `supabase/migrations/20270107000000_grant_doctor_onboarding_read_columns.sql` — 5, 6
- `supabase/migrations/20270108000000_doctor_self_service_avatar.sql` — 5, 6
- `supabase/migrations/20270108000000_recovery_booking.sql` — 2, 5, 6, 8, 12, 15, 33, 34, 35, 36, 40, 51, 52, 55, 57, 60, 69, 71, 77, 79, 83, 84, 85, 86, 88, 90, 93, 94, 97, 101, 112, 120, 125, 127, 136, 142, 144, 157, 159, 161
- `supabase/seed.sql` — 9, 13, 14, 24, 26, 27
