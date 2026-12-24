import crypto from "node:crypto";
import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

export interface CorrelatedRequest extends Request {
	requestId?: string;
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
	use(req: CorrelatedRequest, res: Response, next: NextFunction) {
		const incoming = req.header("x-request-id");
		const requestId =
			incoming && incoming.length <= 128 ? incoming : crypto.randomUUID();
		req.requestId = requestId;
		res.setHeader("x-request-id", requestId);
		next();
	}
}
