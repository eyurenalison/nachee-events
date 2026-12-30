import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";

/**
 * Better Auth core user table + admin MFA / account status fields.
 */
export const users = pgTable(
	"users",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		email: text("email").notNull().unique(),
		emailVerified: boolean("email_verified").notNull().default(false),
		image: text("image"),
		twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
		isActive: boolean("is_active").notNull().default(true),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [uniqueIndex("users_email_idx").on(table.email)],
);

export const sessions = pgTable(
	"sessions",
	{
		id: text("id").primaryKey(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		token: text("token").notNull().unique(),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("sessions_user_id_idx").on(table.userId),
		uniqueIndex("sessions_token_idx").on(table.token),
	],
);

export const accounts = pgTable(
	"accounts",
	{
		id: text("id").primaryKey(),
		accountId: text("account_id").notNull(),
		providerId: text("provider_id").notNull(),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		idToken: text("id_token"),
		accessTokenExpiresAt: timestamp("access_token_expires_at", {
			withTimezone: true,
		}),
		refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
			withTimezone: true,
		}),
		scope: text("scope"),
		password: text("password"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("accounts_user_id_idx").on(table.userId)],
);

export const verifications = pgTable(
	"verifications",
	{
		id: text("id").primaryKey(),
		identifier: text("identifier").notNull(),
		value: text("value").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/**
 * Better Auth two-factor authentication (mandatory for admin roles).
 */
export const twoFactors = pgTable(
	"two_factors",
	{
		id: text("id").primaryKey(),
		secret: text("secret").notNull(),
		backupCodes: text("backup_codes").notNull(),
		verified: boolean("verified").notNull().default(false),
		failedVerificationCount: integer("failed_verification_count")
			.notNull()
			.default(0),
		lockedUntil: timestamp("locked_until", { withTimezone: true }),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
	},
	(table) => [uniqueIndex("two_factors_user_id_idx").on(table.userId)],
);

/**
 * Server-enforced RBAC tables (deny-by-default).
 */
export const roles = pgTable("roles", {
	id: uuid("id").defaultRandom().primaryKey(),
	code: text("code").notNull().unique(),
	name: text("name").notNull(),
	description: text("description").notNull().default(""),
	requiresMfa: boolean("requires_mfa").notNull().default(false),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

export const permissions = pgTable("permissions", {
	id: uuid("id").defaultRandom().primaryKey(),
	code: text("code").notNull().unique(),
	description: text("description").notNull().default(""),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

export const rolePermissions = pgTable(
	"role_permissions",
	{
		roleId: uuid("role_id")
			.notNull()
			.references(() => roles.id, { onDelete: "cascade" }),
		permissionId: uuid("permission_id")
			.notNull()
			.references(() => permissions.id, { onDelete: "cascade" }),
	},
	(table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const userRoles = pgTable(
	"user_roles",
	{
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		roleId: uuid("role_id")
			.notNull()
			.references(() => roles.id, { onDelete: "cascade" }),
		assignedBy: text("assigned_by"),
		assignedAt: timestamp("assigned_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.roleId] }),
		index("user_roles_user_id_idx").on(table.userId),
	],
);

/**
 * Single Active Learning Session enforcement (GATE-07, §9.2).
 * UNIQUE constraint on user_id guarantees atomically at the DB level that a learner
 * can hold at most one active authorized learning session at any moment.
 */
export const activeLearningSessions = pgTable(
	"active_learning_sessions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		userId: text("user_id")
			.notNull()
			.unique()
			.references(() => users.id, { onDelete: "cascade" }),
		authSessionId: text("auth_session_id")
			.notNull()
			.references(() => sessions.id, { onDelete: "cascade" }),
		sessionGeneration: integer("session_generation").notNull().default(1),
		deviceLabel: text("device_label").notNull().default("Web Browser"),
		browserBindingHash: text("browser_binding_hash").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("active_learning_sessions_user_id_uidx").on(table.userId),
		index("active_learning_sessions_auth_session_idx").on(table.authSessionId),
	],
);

/**
 * Append-only audit log (§16) — stores redacted consequential changes only.
 */
export const auditLogs = pgTable(
	"audit_logs",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		actorUserId: text("actor_user_id").references(() => users.id, {
			onDelete: "set null",
		}),
		actorRole: text("actor_role").notNull().default("anonymous"),
		action: text("action").notNull(),
		targetType: text("target_type").notNull(),
		targetId: text("target_id"),
		requestId: text("request_id").notNull(),
		result: text("result").notNull().default("success"),
		redactedChanges: jsonb("redacted_changes").$type<Record<string, unknown>>(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("audit_logs_actor_idx").on(table.actorUserId),
		index("audit_logs_action_idx").on(table.action),
		index("audit_logs_created_at_idx").on(table.createdAt),
	],
);
