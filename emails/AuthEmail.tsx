import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";

type Props = { eyebrow: string; heading: string; body: string; action: string; url: string };

const colors = { ink: "#030303", panel: "#100f0c", gold: "#e0a940", cream: "#f4f0e8", muted: "#a39e94" };

/** Account emails (confirm address, reset password): one message, one button. */
export function AuthEmail({ eyebrow, heading, body, action, url }: Props) {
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
            <Text style={{ color: colors.gold, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", margin: 0 }}>
              {eyebrow}
            </Text>
            <Heading as="h1" style={{ fontSize: 28, margin: "12px 0 16px", color: colors.cream }}>
              {heading}
            </Heading>
            <Text style={{ color: colors.muted, fontSize: 15, lineHeight: "24px" }}>{body}</Text>
            <Button
              href={url}
              style={{
                backgroundColor: colors.gold,
                color: colors.ink,
                borderRadius: 999,
                padding: "14px 26px",
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              {action}
            </Button>
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: "20px" }}>
              If you didn’t ask for this, you can ignore this email.
            </Text>
          </Section>
          <Hr style={{ borderColor: "#ffffff1c", margin: "32px 0 16px" }} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>Train. Build. Prove. Transform. · London</Text>
        </Container>
      </Body>
    </Html>
  );
}
