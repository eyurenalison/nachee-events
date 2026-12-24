import { pathToFileURL } from "node:url";
import { eq } from "drizzle-orm";
import { createQueryDb } from "./client.js";
import { permissions, rolePermissions, roles } from "./schema/auth.js";

export const DEFAULT_ROLES = [
	{
		code: "super_admin",
		name: "Super Administrator",
		description: "Full system, security, RBAC, and operational authority",
		requiresMfa: true,
	},
	{
		code: "admin",
		name: "Administrator",
		description:
			"Operational management across CMS, events, courses, and bookings",
		requiresMfa: true,
	},
	{
		code: "content_editor",
		name: "Content Editor",
		description:
			"CMS pages, services, portfolio works, FAQs, and legal drafts/publishing",
		requiresMfa: true,
	},
	{
		code: "finance_manager",
		name: "Finance Manager",
		description: "Payments, invoices, reconciliations, and restricted refunds",
		requiresMfa: true,
	},
	{
		code: "support_agent",
		name: "Support Agent",
		description: "Enquiries, learner support, and audited session transfers",
		requiresMfa: true,
	},
	{
		code: "learner",
		name: "Learner",
		description: "Verified account holder eligible to enroll in cohorts",
		requiresMfa: false,
	},
	{
		code: "customer",
		name: "Customer",
		description:
			"Optional registered account holder managing own enquiries/bookings",
		requiresMfa: false,
	},
] as const;

export const DEFAULT_PERMISSIONS = [
	{ code: "admin.users.read", description: "View staff and user accounts" },
	{
		code: "admin.users.write",
		description: "Manage user roles and account status",
	},
	{
		code: "admin.roles.read",
		description: "View roles and permission matrices",
	},
	{
		code: "admin.roles.write",
		description: "Manage roles and permission grants",
	},
	{
		code: "admin.audit.read",
		description: "View append-only operational audit logs",
	},
	{
		code: "cms.publish",
		description: "Publish public pages and invalidate projections",
	},
	{ code: "finance.refund", description: "Issue audited payment refunds" },
	{
		code: "learning.session.transfer",
		description: "Support audited learner session transfers",
	},
] as const;

export async function runSeed() {
	const url =
		process.env.DATABASE_URL ??
		"postgresql://nachee:nachee_dev_password@127.0.0.1:5433/nachee_events";
	const driver = process.env.DATABASE_DRIVER === "neon" ? "neon" : "local";

	const db = createQueryDb({ url, driver });

	for (const role of DEFAULT_ROLES) {
		await db.insert(roles).values(role).onConflictDoNothing({
			target: roles.code,
		});
	}

	for (const perm of DEFAULT_PERMISSIONS) {
		await db.insert(permissions).values(perm).onConflictDoNothing({
			target: permissions.code,
		});
	}

	const [superAdmin] = await db
		.select()
		.from(roles)
		.where(eq(roles.code, "super_admin"));

	if (superAdmin) {
		const allPerms = await db.select().from(permissions);
		for (const perm of allPerms) {
			await db
				.insert(rolePermissions)
				.values({ roleId: superAdmin.id, permissionId: perm.id })
				.onConflictDoNothing();
		}
	}

	console.log("Seeded Nachee Events default RBAC roles and permissions.");
}

const isDirectRun =
	typeof process.argv[1] === "string" &&
	import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
	runSeed()
		.then(() => process.exit(0))
		.catch((err) => {
			console.error("Seed failed:", err);
			process.exit(1);
		});
}
