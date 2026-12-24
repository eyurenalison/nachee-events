import { DocumentBuilder } from "@nestjs/swagger";

export function buildOpenApiConfig() {
	return new DocumentBuilder()
		.setTitle("Nachee Events API")
		.setDescription(
			"Authoritative REST v1 API for Nachee Events — Public CMS projections, WhatsApp consultations, bookings, special events, cohort learning, private media leases, payments, and administration.",
		)
		.setVersion("0.1.0")
		.addCookieAuth("better-auth.session_token")
		.build();
}
