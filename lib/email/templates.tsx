import { Body, Button, Container, Head, Heading, Hr, Html, Img, Preview, render, Text } from "@react-email/components";
import type { CSSProperties, ReactElement } from "react";
import { DEFAULT_EMAIL_BRANDING, type EmailBranding } from "@/features/instance/email-branding";
import type { CalendarPart } from "@/lib/email/transport";
import { formatDateTimeRange, timeZoneLabel } from "@/lib/format";
import { translate, normalizeLocale } from "@/lib/i18n/messages";
import type { EmailContent } from "@/lib/jobs/queues";

/**
 * Transactional email templates. Rendered by the worker from a template name + props, so job
 * payloads stay small and never contain rendered HTML.
 */

export type EmailTemplateInput = EmailContent;

export type RenderedEmail = { subject: string; html: string; text: string; calendar?: CalendarPart };

const styles = {
  body: { backgroundColor: "#f6f7f9", fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif" },
  container: { backgroundColor: "#ffffff", borderRadius: 8, margin: "32px auto", maxWidth: 480, padding: 32 },
  heading: { fontSize: 20, margin: "0 0 16px" },
  text: { color: "#334155", fontSize: 14, lineHeight: "22px" },
  muted: { color: "#64748b", fontSize: 12, lineHeight: "18px" },
  logo: { height: 32, margin: "0 0 20px", width: "auto" },
};

/** Call-to-action button in the instance's email button color (ADM-011). */
const buttonStyle = (b: EmailBranding): CSSProperties => ({
  backgroundColor: b.buttonColor,
  borderRadius: 6,
  color: b.buttonTextColor,
  fontSize: 14,
  padding: "10px 18px",
});

function emailText(locale: string | undefined, message: string, values: Record<string, string | number> = {}): string {
  return translate(locale ?? "en", message).replace(/\{(\w+)\}/g, (match, key: string) => Object.hasOwn(values, key) ? String(values[key]) : match);
}

function localizedFooter(branding: EmailBranding, locale: string | undefined, kind: "account" | "booking"): string {
  const message = kind === "booking" ? "Sent by {app} on behalf of your host." : "Sent by {app}. If you didn’t request this, you can ignore it.";
  const original = kind === "booking" ? branding.bookingFooter : branding.accountFooter;
  return original === emailText("en", message, { app: branding.appName }) ? emailText(locale, message, { app: branding.appName }) : original;
}

function Layout(props: { branding: EmailBranding; preview: string; heading: string; footer?: string; locale?: string; children: React.ReactNode }) {
  return (
    <Html lang={normalizeLocale(props.locale) === "fr" ? "fr" : normalizeLocale(props.locale) === "ru" ? "ru" : "en"}>
      <Head />
      <Preview>{props.preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {props.branding.logoUrl ? <Img src={props.branding.logoUrl} alt={props.branding.appName} style={styles.logo} /> : null}
          <Heading style={styles.heading}>{props.heading}</Heading>
          {props.children}
          <Hr />
          <Text style={styles.muted}>{props.footer ?? props.branding.accountFooter}</Text>
        </Container>
      </Body>
    </Html>
  );
}

function ActionEmail(props: { branding: EmailBranding; preview: string; heading: string; intro: string; cta: string; url: string; note: string; locale?: string }) {
  const footer = localizedFooter(props.branding, props.locale, "account");
  return (
    <Layout branding={props.branding} preview={props.preview} heading={props.heading} locale={props.locale} footer={footer}>
      <Text style={styles.text}>{props.intro}</Text>
      <Button href={props.url} style={buttonStyle(props.branding)}>
        {props.cta}
      </Button>
      <Text style={styles.muted}>{props.note}</Text>
      <Text style={styles.muted}>{emailText(props.locale, "Or paste this link into your browser:")} {props.url}</Text>
    </Layout>
  );
}

type BookingProps = Extract<EmailContent, { template: "booking-scheduled" | "booking-cancelled" | "booking-requested" | "booking-rejected" }>["props"];

function Occurrences({ props }: { props: { occurrences?: { start: number; end: number }[]; timeZone: string; locale: string; hour12: boolean } }) {
  if (!props.occurrences?.length) return <></>;
  return (
    <Text style={styles.text}>
      <strong>{emailText(props.locale, "All {count} dates:", { count: props.occurrences.length })}</strong>
      {props.occurrences.map((o) => (
        <span key={o.start}>
          <br />• {formatDateTimeRange(o.start, o.end, props)}
        </span>
      ))}
    </Text>
  );
}

function Answers({ answers }: { answers?: { label: string; value: string }[] }) {
  if (!answers?.length) return <></>;
  return (
    <Text style={styles.text}>
      {answers.map((a, i) => (
        <span key={a.label}>
          {i > 0 ? <br /> : null}
          <strong>{a.label}:</strong> {a.value}
        </span>
      ))}
    </Text>
  );
}

/** The booking facts every booking email lists. */
type BookingSummary = Pick<BookingProps, "audience" | "title" | "start" | "end" | "timeZone" | "locale" | "hour12" | "hostName" | "attendeeName" | "attendeeEmail" | "location">;

function BookingDetails({ props }: { props: BookingSummary }) {
  const when = formatDateTimeRange(props.start, props.end, props);
  const other = props.audience === "attendee" ? props.hostName : `${props.attendeeName} (${props.attendeeEmail})`;
  return (
    <>
      <Text style={styles.text}>
        <strong>{emailText(props.locale, "What")}:</strong> {props.title}
        <br />
        <strong>{emailText(props.locale, "When")}:</strong> {when}
        <br />
        <strong>{emailText(props.locale, "Time zone")}:</strong> {timeZoneLabel(props.timeZone, props.start, props.locale)}
        <br />
        <strong>{emailText(props.locale, props.audience === "attendee" ? "Host" : "Invitee")}:</strong> {other}
        {props.location ? (
          <>
            <br />
            <strong>{emailText(props.locale, "Where")}:</strong> {props.location}
          </>
        ) : null}
      </Text>
    </>
  );
}

function build(input: EmailTemplateInput, b: EmailBranding): { subject: string; element: ReactElement; calendar?: CalendarPart } {
  const button = buttonStyle(b);
  const locale = "locale" in input.props ? input.props.locale : undefined;
  const t = (message: string, values?: Record<string, string | number>) => emailText(locale, message, values);
  const BOOKING_FOOTER = localizedFooter(b, locale, "booking");
  switch (input.template) {
    case "verify-email":
      return {
        subject: t("Verify your email address"),
        element: (
          <ActionEmail
            branding={b}
            locale={locale}
            preview={t("Confirm your email to finish setting up {app}", { app: b.appName })}
            heading={t("Welcome, {name}", { name: input.props.name })}
            intro={t("Confirm your email address to finish setting up your account.")}
            cta={t("Verify email")}
            url={input.props.url}
            note={t("This link expires in 24 hours.")}
          />
        ),
      };
    case "reset-password":
      return {
        subject: t("Reset your password"),
        element: (
          <ActionEmail
            branding={b}
            locale={locale}
            preview={t("Reset your {app} password", { app: b.appName })}
            heading={t("Hi {name}", { name: input.props.name })}
            intro={t("We received a request to reset your password.")}
            cta={t("Reset password")}
            url={input.props.url}
            note={t("This link can be used once and expires in 60 minutes.")}
          />
        ),
      };
    case "booking-scheduled": {
      const p = input.props;
      const verb = t(p.rescheduled ? "Rescheduled" : p.reassigned ? "Updated" : "Confirmed");
      const subject = `${verb}: ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      const heading = p.reassigned && !p.rescheduled ? t("Your meeting is now with {name}", { name: p.hostName }) : t(p.rescheduled ? "Your meeting was rescheduled" : p.accepted ? "Your booking was confirmed" : p.occurrences?.length ? "Your recurring meeting is booked" : "Your meeting is booked");
      return {
        subject,
        calendar: p.ics,
        element: (
          <Layout branding={b} preview={subject} heading={heading} footer={BOOKING_FOOTER} locale={locale}>
            <BookingDetails props={p} />
            <Occurrences props={p} />
            <Answers answers={p.answers} />
            {p.notes ? <Text style={styles.text}>{t("Notes:")} {p.notes}</Text> : <></>}
            <Button href={p.manageUrl} style={button}>
              {p.audience === "attendee" ? t("Reschedule or cancel") : t("View in {app}", { app: b.appName })}
            </Button>
            <Text style={styles.muted}>{t("The calendar invitation is attached.")}</Text>
          </Layout>
        ),
      };
    }
    case "booking-cancelled": {
      const p = input.props;
      const subject = `${t("Cancelled")}: ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      const by = p.cancelledBy === "host" ? p.hostName : p.cancelledBy === "attendee" ? p.attendeeName : b.appName;
      return {
        subject,
        calendar: p.ics,
        element: (
          <Layout branding={b} preview={subject} heading={t("This meeting was cancelled")} footer={BOOKING_FOOTER} locale={locale}>
            <BookingDetails props={p} />
            <Text style={styles.text}>
              {t("Cancelled by {name}.", { name: by })}{p.reason ? ` ${t("Reason:")} ${p.reason}` : ""}
            </Text>
            {p.rebookUrl ? (
              <Button href={p.rebookUrl} style={button}>
                {t("Pick a new time")}
              </Button>
            ) : (
              <></>
            )}
          </Layout>
        ),
      };
    }
    case "booking-requested": {
      const p = input.props;
      const host = p.audience === "host";
      const subject = `${t(host ? "New booking request" : "Booking requested")}: ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading={t(host ? "Someone wants to book you" : "Your request was sent")} footer={BOOKING_FOOTER} locale={locale}>
            <BookingDetails props={p} />
            <Occurrences props={p} />
            <Answers answers={p.answers} />
            {p.notes ? <Text style={styles.text}>{t("Notes:")} {p.notes}</Text> : <></>}
            {host && p.acceptUrl && p.rejectUrl ? (
              <Text style={styles.text}>
                <Button href={p.acceptUrl} style={button}>
                  {t("Accept")}
                </Button>{" "}
                <Button href={p.rejectUrl} style={{ ...button, backgroundColor: "#b91c1c", color: "#ffffff" }}>
                  {t("Reject")}
                </Button>
              </Text>
            ) : (
              <Text style={styles.text}>{t("{name} needs to confirm this booking. You’ll get an email with the calendar invitation once they do.", { name: p.hostName })}</Text>
            )}
            <Button href={p.manageUrl} style={button}>
              {t(host ? "Open your bookings" : "View or cancel the request")}
            </Button>
          </Layout>
        ),
      };
    }
    case "booking-rejected": {
      const p = input.props;
      const subject = `${t("Declined")}: ${p.title} — ${formatDateTimeRange(p.start, p.end, p)}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading={t("Your booking request was declined")} footer={BOOKING_FOOTER} locale={locale}>
            <BookingDetails props={p} />
            <Text style={styles.text}>
              {t("{name} can’t make this time.", { name: p.hostName })}{p.reason ? ` ${t("Reason:")} ${p.reason}` : ""}
            </Text>
            {p.rebookUrl ? (
              <Button href={p.rebookUrl} style={button}>
                {t("Pick another time")}
              </Button>
            ) : (
              <></>
            )}
          </Layout>
        ),
      };
    }
    case "reschedule-requested": {
      const p = input.props;
      const subject = `${t("Please pick a new time")}: ${p.title}`;
      return {
        subject,
        element: (
          <Layout branding={b} preview={subject} heading={t("{name} asked you to pick a new time", { name: p.hostName })} footer={BOOKING_FOOTER} locale={locale}>
            <Text style={styles.text}>
              {t("{name} can’t make the time below and asked you to choose another one. Your meeting stays booked for this time until you pick a new one.", { name: p.hostName })}
            </Text>
            {p.message ? <Text style={styles.text}>{t("Message from {name}:", { name: p.hostName })} {p.message}</Text> : <></>}
            <BookingDetails props={p} />
            <Button href={p.rescheduleUrl} style={button}>
              {t("Pick a new time")}
            </Button>
            <Text style={styles.muted}>
              {t("Can’t find a time that works?")} <a href={p.manageUrl}>{t("View or cancel the booking")}</a>.
            </Text>
          </Layout>
        ),
      };
    }
    case "workflow": {
      const p = input.props;
      return {
        subject: p.subject,
        element: (
          <Layout branding={b} preview={p.subject} heading={p.subject} footer={BOOKING_FOOTER} locale={locale}>
            {p.body.split(/\n{2,}/).map((para, i) => (
              <Text key={i} style={{ ...styles.text, whiteSpace: "pre-line" }}>
                {para}
              </Text>
            ))}
            <Button href={p.bookingUrl} style={button}>
              View booking
            </Button>
          </Layout>
        ),
      };
    }
    case "integration-error":
      return {
        subject: `Reconnect ${input.props.provider} to keep your calendar in sync`,
        element: (
          <ActionEmail
            branding={b}
            preview={`${input.props.provider} stopped working`}
            heading={`Hi ${input.props.name}`}
            intro={`${b.appName} can no longer access your ${input.props.provider} account (${input.props.account}). Until you reconnect it, new bookings won’t appear in that calendar and its events won’t block your availability.`}
            cta="Reconnect"
            url={input.props.url}
            note="Bookings keep working in the meantime."
          />
        ),
      };
    case "team-invitation": {
      const { inviterName, teamName, role, url } = input.props;
      const translatedRole = locale === "fr" || locale === "ru" ? t(role) : role === "member" ? "a member" : `an ${role}`;
      const values = { inviter: inviterName, team: teamName, app: b.appName, role: translatedRole };
      return {
        subject: t("{inviter} invited you to {team} on {app}", values),
        element: (
          <ActionEmail
            branding={b}
            locale={locale}
            preview={t("Join {team}", values)}
            heading={t("Join {team}", values)}
            intro={t("{inviter} invited you to join {team} as {role}. Sign in with this email address to accept or decline — new here? Use “Email me a sign-in link” on the sign-in page with this address to create your account.", values)}
            cta={t("View invitation")}
            url={url}
            note={t("The invitation expires in 14 days.")}
          />
        ),
      };
    }
    case "magic-link":
      return {
        subject: t("Your sign in link"),
        element: (
          <ActionEmail
            branding={b}
            locale={locale}
            preview={t("Sign in to {app}", { app: b.appName })}
            heading={t("Sign in to {app}", { app: b.appName })}
            intro={t("Use the button below to sign in.")}
            cta={t("Sign in")}
            url={input.props.url}
            note={t("This link can be used once and expires in 15 minutes.")}
          />
        ),
      };

  }
}

export async function renderEmail(input: EmailTemplateInput, branding: EmailBranding = DEFAULT_EMAIL_BRANDING): Promise<RenderedEmail> {
  const { subject, element, calendar } = build(input, branding);
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return calendar ? { subject, html, text, calendar } : { subject, html, text };
}
