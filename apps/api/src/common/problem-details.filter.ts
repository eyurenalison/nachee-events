import {
	ArgumentsHost,
	Catch,
	ExceptionFilter,
	HttpException,
	HttpStatus,
} from "@nestjs/common";
import type { Response } from "express";
import type { CorrelatedRequest } from "./request-id.middleware.js";

/**
 * Global RFC 9457 Problem Details exception filter (§14.1).
 * Never leaks raw stack traces, tokens, or secrets in responses.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const res = ctx.getResponse<Response>();
		const req = ctx.getRequest<CorrelatedRequest>();

		const requestId = req.requestId ?? "unknown";
		const status =
			exception instanceof HttpException
				? exception.getStatus()
				: HttpStatus.INTERNAL_SERVER_ERROR;

		let title = HttpStatus[status] ?? "Internal Server Error";
		let detail = "An unexpected error occurred.";
		let errors: Array<{ path: string; message: string }> | undefined;

		if (exception instanceof HttpException) {
			const response = exception.getResponse();
			if (typeof response === "string") {
				detail = response;
			} else if (typeof response === "object" && response !== null) {
				const body = response as Record<string, unknown>;
				if (typeof body.title === "string") title = body.title;
				if (typeof body.message === "string") {
					detail = body.message;
				} else if (Array.isArray(body.message)) {
					detail = body.message.join("; ");
				} else if (typeof body.detail === "string") {
					detail = body.detail;
				}
				if (Array.isArray(body.errors)) {
					errors = body.errors as Array<{ path: string; message: string }>;
				}
			}
		}

		res
			.status(status)
			.type("application/problem+json")
			.json({
				type: `https://api.nachee-events.local/problems/${status}`,
				title,
				status,
				detail,
				instance: req.originalUrl,
				requestId,
				...(errors ? { errors } : {}),
			});
	}
}
