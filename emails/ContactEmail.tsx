import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";

type Props = {
  heading: string;
  body: string;
  /** Label / value pairs shown under the heading. */
  details?: [label: string, value: string][];
  /** The visitor's own words, shown in a quote block. */
  message?: string;
  url?: string;
  action?: string;
};

const colors = { ink: "#030303", panel: "#100f0c", gold: "#e0a940", cream: "#f4f0e8", muted: "#a39e94" };

/** Contact-form emails: the alert to the team and the confirmation to the visitor. */
export function ContactEmail({ heading, body, details = [], message, url, action }: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{heading}</Preview>
      <Body style={{ backgroundColor: colors.ink, color: colors.cream, fontFamily: "Arial, sans-serif", margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "40px 24px" }}>
          <Text style={{ fontSize: 20, fontWeight: 700, margin: "0 0 32px" }}>
            Trustedtr<span style={{ color: colors.gold }}>Ai</span>ner
          </Text>
          <Section
            style={{ backgroundColor: colors.panel, border: "1px solid #e0a94057", borderRadius: 16, padding: 32 }}
          >
            <Heading as="h1" style={{ fontSize: 26, margin: "0 0 16px", color: colors.cream }}>
              {heading}
            </Heading>
            <Text style={{ color: colors.muted, fontSize: 15, lineHeight: "24px" }}>{body}</Text>
            {details.map(([label, value]) => (
              <Text key={label} style={{ color: colors.cream, fontSize: 15, margin: "4px 0" }}>
                <span style={{ color: colors.muted }}>{label}: </span>
                {value}
              </Text>
            ))}
            {message && (
              <>
                <Hr style={{ borderColor: "#ffffff1c", margin: "20px 0" }} />
                <Text
                  style={{
                    color: colors.cream,
                    fontSize: 15,
                    lineHeight: "24px",
                    margin: "0 0 8px",
                    whiteSpace: "pre-wrap",
                    borderLeft: `3px solid ${colors.gold}`,
                    paddingLeft: 14,
                  }}
                >
                  {message}
                </Text>
              </>
            )}
            {url && action && (
              <Button
                href={url}
                style={{
                  backgroundColor: colors.gold,
                  color: colors.ink,
                  borderRadius: 999,
                  padding: "14px 26px",
                  fontSize: 15,
                  fontWeight: 700,
                  marginTop: 24,
                }}
              >
                {action}
              </Button>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
