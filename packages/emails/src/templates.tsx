import {
	Body,
	Button,
	Container,
	Head,
	Heading,
	Hr,
	Html,
	Preview,
	Section,
	Text,
} from "@react-email/components";
import type * as React from "react";

interface BrandedEmailShellProps {
	preview: string;
	eyebrow: string;
	title: string;
	children: React.ReactNode;
	ctaLabel?: string;
	ctaHref?: string;
}

export function BrandedEmailShell({
	preview,
	eyebrow,
	title,
	children,
	ctaLabel,
	ctaHref,
}: BrandedEmailShellProps) {
	return (
		<Html lang="en">
			<Head />
			<Preview>{preview}</Preview>
			<Body
				style={{
					backgroundColor: "#F6F3EE",
					fontFamily: "'Nunito Sans', Arial, sans-serif",
					color: "#1C1C1C",
					margin: 0,
					padding: "24px 12px",
				}}
			>
				<Container
					style={{
						maxWidth: "560px",
						margin: "0 auto",
						backgroundColor: "#FFFFFF",
						border: "1px solid #E5DFD5",
					}}
				>
					<Section
						style={{
							backgroundColor: "#3B1554",
							padding: "24px 28px",
						}}
					>
						<Text
							style={{
								color: "#F7D9E8",
								fontSize: "11px",
								fontWeight: 700,
								letterSpacing: "0.14em",
								textTransform: "uppercase",
								margin: "0 0 6px 0",
							}}
						>
							Nachee Events · {eyebrow}
						</Text>
						<Heading
							style={{
								color: "#FFFFFF",
								fontSize: "24px",
								lineHeight: "1.25",
								margin: 0,
							}}
						>
							{title}
						</Heading>
					</Section>

					<Section style={{ padding: "28px" }}>
						{children}

						{ctaLabel && ctaHref && (
							<Section style={{ marginTop: "24px" }}>
								<Button
									href={ctaHref}
									style={{
										backgroundColor: "#3B1554",
										color: "#FFFFFF",
										padding: "12px 22px",
										fontSize: "13px",
										fontWeight: 700,
										textDecoration: "none",
										display: "inline-block",
									}}
								>
									{ctaLabel}
								</Button>
							</Section>
						)}
					</Section>

					<Hr style={{ borderColor: "#E5DFD5", margin: 0 }} />
					<Section style={{ padding: "18px 28px", backgroundColor: "#FAF8F5" }}>
						<Text
							style={{
								fontSize: "12px",
								color: "#6B6560",
								margin: 0,
								lineHeight: "1.5",
							}}
						>
							Nachee Events — Events Management, Bespoke Baking &amp; Cohort
							Courses. Contact: +234185238828.
						</Text>
					</Section>
				</Container>
			</Body>
		</Html>
	);
}

export function PaymentReceiptEmail(props: {
	customerName: string;
	reference: string;
	amountFormatted: string;
	purposeLabel: string;
	paidAtLabel: string;
}) {
	return (
		<BrandedEmailShell
			preview={`Payment receipt ${props.reference} — ${props.amountFormatted}`}
			eyebrow="Payment Receipt"
			title="Payment Confirmed"
		>
			<Text style={{ fontSize: "15px", lineHeight: "1.6", marginTop: 0 }}>
				Hello {props.customerName},
			</Text>
			<Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
				We have confirmed your payment of{" "}
				<strong>{props.amountFormatted}</strong> for{" "}
				<strong>{props.purposeLabel}</strong>.
			</Text>
			<Section
				style={{
					backgroundColor: "#FAF8F5",
					border: "1px solid #E5DFD5",
					padding: "14px 16px",
					marginTop: "16px",
				}}
			>
				<Text style={{ fontSize: "13px", margin: "0 0 6px 0" }}>
					<strong>Reference:</strong> {props.reference}
				</Text>
				<Text style={{ fontSize: "13px", margin: "0 0 6px 0" }}>
					<strong>Amount:</strong> {props.amountFormatted}
				</Text>
				<Text style={{ fontSize: "13px", margin: 0 }}>
					<strong>Confirmed:</strong> {props.paidAtLabel}
				</Text>
			</Section>
		</BrandedEmailShell>
	);
}

export function BookingQuotationEmail(props: {
	customerName: string;
	bookingCode: string;
	eventTitle: string;
	totalFormatted: string;
	depositFormatted: string;
	scopedQuoteUrl: string;
}) {
	return (
		<BrandedEmailShell
			preview={`Your Nachee Events quotation (${props.bookingCode}) is ready`}
			eyebrow="Event Quotation"
			title={`Quotation for ${props.eventTitle}`}
			ctaLabel="Review & Accept Quotation"
			ctaHref={props.scopedQuoteUrl}
		>
			<Text style={{ fontSize: "15px", lineHeight: "1.6", marginTop: 0 }}>
				Hello {props.customerName},
			</Text>
			<Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
				Your tailored quotation for <strong>{props.eventTitle}</strong> (Booking{" "}
				<strong>{props.bookingCode}</strong>) is ready to review.
			</Text>
			<Section
				style={{
					backgroundColor: "#FAF8F5",
					border: "1px solid #E5DFD5",
					padding: "14px 16px",
					marginTop: "16px",
				}}
			>
				<Text style={{ fontSize: "13px", margin: "0 0 6px 0" }}>
					<strong>Total Quotation:</strong> {props.totalFormatted}
				</Text>
				<Text style={{ fontSize: "13px", margin: 0 }}>
					<strong>Deposit to Confirm:</strong> {props.depositFormatted}
				</Text>
			</Section>
		</BrandedEmailShell>
	);
}

export function EventRegistrationEmail(props: {
	guestName: string;
	eventTitle: string;
	eventDateLabel: string;
	ticketCode: string;
}) {
	return (
		<BrandedEmailShell
			preview={`Registration confirmed for ${props.eventTitle}`}
			eyebrow="Event Registration"
			title="You're Registered!"
		>
			<Text style={{ fontSize: "15px", lineHeight: "1.6", marginTop: 0 }}>
				Hello {props.guestName},
			</Text>
			<Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
				Your spot for <strong>{props.eventTitle}</strong> on{" "}
				<strong>{props.eventDateLabel}</strong> is confirmed.
			</Text>
			<Text style={{ fontSize: "14px", fontWeight: 700 }}>
				Ticket Code: {props.ticketCode}
			</Text>
		</BrandedEmailShell>
	);
}

export function CourseEnrollmentEmail(props: {
	learnerName: string;
	courseTitle: string;
	cohortName: string;
	learningUrl: string;
}) {
	return (
		<BrandedEmailShell
			preview={`Welcome to ${props.courseTitle} — ${props.cohortName}`}
			eyebrow="Course Enrollment"
			title={`Welcome to ${props.courseTitle}`}
			ctaLabel="Open My Learning"
			ctaHref={props.learningUrl}
		>
			<Text style={{ fontSize: "15px", lineHeight: "1.6", marginTop: 0 }}>
				Hello {props.learnerName},
			</Text>
			<Text style={{ fontSize: "15px", lineHeight: "1.6" }}>
				Your enrollment in <strong>{props.cohortName}</strong> is confirmed.
				Sign in to your verified learning account to access your cohort
				curriculum and release schedule.
			</Text>
		</BrandedEmailShell>
	);
}
