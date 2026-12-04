# French localization for the fork

## Phase 1 — initial implementation (review required)

- Persist French using the existing user locale field; no database migration. Existing English and Turkish formatting settings remain supported.
- Optional runtime `DEFAULT_LOCALE=fr` sets the default for new accounts and unsupported browser languages. Anonymous visitors use their supported browser language; existing accounts use their saved preference.
- Explicit English-to-French message catalog with English fallback. Do not translate arbitrary event titles, roles used as machine identifiers, URLs, or user-generated text.
- Initial coverage: dashboard navigation, profile preferences, authentication forms, team list/detail headings, team invitation and host forms, month/week-view calendar, booking preferences, public booking details form, team availability grid and invitation acceptance.
- Tests added for language selection, normalization and fallback, and French profile validation.

## Phase 2 — incremental coverage

- Localized calendar settings page headings, connection feedback, summary and empty state, plus dashboard reconnect alert. Nested connection controls and provider configuration hints still need localization.

## Phase 3 — calendar onboarding and invitations

- Localized connection menus, CalDAV/ICS dialogs, account actions, conflict/destination labels, and disconnect confirmation. Provider names and calendar names are preserved. Provider-specific errors and validation strings still require review.
- Team invitations now use the recipient’s saved locale or instance default for new invitees. French subject, body, CTA, expiry, link instructions and default footer are translated. Existing queued emails remain compatible; custom branding footer remains untouched. Added a French email rendering test.
- Remaining transactional emails and full runtime testing are still pending.

## Phase 4 — account emails

- Verification, password reset and magic-link emails now use the recipient’s saved locale or the instance default, with French subject, body, CTA, expiry and link instructions. Existing queued payloads remain readable because the locale field is optional. Added French account-email rendering coverage; English fallback retained.
- Booking notifications, reminders, provider reconnect emails and remaining UI areas still need translation and verification.

## Phase 5 — Russian preview and shared catalogs

- Central locale registry supports en/tr/fr/ru, including profile validation, default locale and backward-compatible queued email payloads. French and Russian catalogs are separate files. Russian is experimental; missing labels fall back to English and existing French UI is preserved.
- Added French/Russian public event list, layout selector and cancellation controls. Added normalization and Russian profile validation tests. Full UI, emails and test execution remain in progress.

## Phase 6 — multilingual booking and account emails

- French and Russian system-generated confirmations, cancellations, requests, declines and reschedule requests now localize the subject, booking facts, CTA and default footer using recipient locale. ICS attachments and links are unchanged. French/Russian account and invitation emails share the same catalog; custom branding and custom workflow content stay untouched.
- Added tests for French/Russian booking email rendering and attachment preservation, and Russian sign-in links. These tests are written but not yet executed.

## Phase 7 — public booking management and dashboard

- Localized public booking confirmation/manage page, verification screen, Russian date/clock formatting, dashboard onboarding, overview cards and booking list headings. Dynamic names and links remain unchanged. Shared placeholder interpolation introduced. French and Russian catalogs extended.
- Remaining: deep event editor, availability editor, administration, routing forms, booking row/detail actions, provider reconnect notifications, custom workflow controls and final UI audit. No claim of complete French coverage yet.

## Phase 8 — event and schedule editors

- Translated core event editor fields, advanced booking rules, event list/actions, booking-question controls, single-use links, and weekly schedule/override controls. Machine identifiers and user-entered content remain unchanged. Some dynamic and provider-specific labels still require audit.

## Phase 9 — event, availability and admin pages

- Localized event type and availability page headings/actions, scheduling diagnostics headings, admin overview/users and tabs. Remaining deep admin settings, routing builder, notification workflows and residual validation messages require a further pass.

## Phase 10 — booking management and routing controls

- Localized booking filters, host booking rows and actions, no-show marking, approval/rejection, public booking details, and routing-form builder/public form main controls. All booking decisions and form payloads are unchanged. Remaining user-facing English fallback in deeper routing/admin components, validation and provider-specific messages still requires review.

## Remaining work

- Complete all dashboard, availability, administration, integration, event editing and public booking screens (including layout selector, errors, confirmations and reschedules).
- Translate transactional emails based on recipient locale (not the operator’s locale); ensure invitation, booking, cancellation, reschedule and password flows work with ICS and provider integrations.
- Localize accessibility labels, dynamic messages and pluralization, then migrate source strings to stable ICU keys/next-intl if needed; retain Turkish formatting and English fallback.
- Run full lint/typecheck/unit/integration/E2E suites; test language changes, auth, anonymous French booking, team invitations, calendar connection, collective bookings, and English regressions in a separate instance before deployment.
- Build the fork's image rather than pulling upstream; set SOURCE_URL to the fork. Do not change secrets or the PostgreSQL volume during rollout.

This is incremental localization, not a fully French release. No production deployment is part of this branch.
