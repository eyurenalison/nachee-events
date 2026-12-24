import { BadRequestException, PipeTransform } from "@nestjs/common";
import type { ZodType } from "zod";

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
	constructor(private readonly schema: ZodType<T>) {}

	transform(value: unknown): T {
		const result = this.schema.safeParse(value);
		if (!result.success) {
			const errors = result.error.issues.map((issue) => ({
				path: issue.path.join("."),
				message: issue.message,
			}));
			throw new BadRequestException({
				title: "Validation Failed",
				detail: "Request payload failed schema validation.",
				errors,
			});
		}
		return result.data;
	}
}
