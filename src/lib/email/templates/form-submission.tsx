/**
 * lib/email/templates/form-submission.tsx
 *
 * Sent to the form's `notifyEmails` list when a new submission comes in.
 * The `data` object is the validated key/value map of form field responses.
 *
 * This template is intentionally generic — it renders whatever fields the
 * form contains as a simple table. No hardcoded field names.
 */

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
  Hr,
  Section,
} from "@react-email/components";

interface FormSubmissionEmailProps {
  formName: string;
  data:     Record<string, unknown>;
}

export function FormSubmissionEmail({ formName, data }: FormSubmissionEmailProps) {
  const entries = Object.entries(data).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );

  return (
    <Html lang="en">
      <Head />
      <Preview>New {formName} submission</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Heading style={styles.heading}>New submission</Heading>

          <Text style={styles.subheading}>{formName}</Text>

          <Section style={styles.tableSection}>
            <table style={styles.table}>
              <tbody>
                {entries.map(([key, value]) => (
                  <tr key={key} style={styles.row}>
                    <td style={styles.label}>
                      {/* Convert camelCase/snake_case keys to readable labels */}
                      {key
                        .replace(/([A-Z])/g, " $1")
                        .replace(/_/g, " ")
                        .replace(/^./, (c) => c.toUpperCase())}
                    </td>
                    <td style={styles.value}>
                      {typeof value === "boolean"
                        ? value ? "Yes" : "No"
                        : String(value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Hr style={styles.hr} />

          <Text style={styles.footer}>
            This notification was sent because your email is listed as a
            recipient for the <strong>{formName}</strong> form. Manage
            notification settings in the admin panel under Forms.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default FormSubmissionEmail;

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = {
  body: {
    backgroundColor: "#f4f4f5",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    margin: "0",
    padding: "0",
  },
  container: {
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    margin: "40px auto",
    maxWidth: "600px",
    padding: "40px 32px",
  },
  heading: {
    color: "#09090b",
    fontSize: "22px",
    fontWeight: "600",
    lineHeight: "1.3",
    margin: "0 0 4px",
  },
  subheading: {
    color: "#71717a",
    fontSize: "14px",
    margin: "0 0 28px",
  },
  tableSection: {
    margin: "0 0 24px",
  },
  table: {
    borderCollapse: "collapse" as const,
    width: "100%",
  },
  row: {
    borderBottom: "1px solid #e4e4e7",
  },
  label: {
    color: "#52525b",
    fontSize: "13px",
    fontWeight: "500",
    padding: "10px 16px 10px 0",
    verticalAlign: "top" as const,
    whiteSpace: "nowrap" as const,
    width: "1%",
  },
  value: {
    color: "#09090b",
    fontSize: "14px",
    lineHeight: "1.5",
    padding: "10px 0",
    verticalAlign: "top" as const,
    whiteSpace: "pre-wrap" as const,
  },
  hr: {
    borderColor: "#e4e4e7",
    margin: "24px 0",
  },
  footer: {
    color: "#a1a1aa",
    fontSize: "12px",
    lineHeight: "1.5",
    margin: "0",
  },
} as const;