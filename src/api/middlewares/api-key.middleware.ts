import { Injectable, NestMiddleware } from '@nestjs/common';
import { ServiceType } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ApiKeyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const service = req.headers['service'];
    const authHeader = req.headers['authorization'] as string;

    // Validate the Service header
    // Ensure it is present and matches one of the ServiceType enum values
    if (
      !service ||
      !Object.values(ServiceType).includes(service as ServiceType)
    ) {
      return res
        .status(400)
        .json({ error: 'Invalid or missing Service header' });
    }

    // Validate the Authorization header
    // Ensure it is present and starts with 'Bearer '
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res
        .status(401)
        .json({ error: 'Missing or invalid Authorization header' });
    }

    const apiKey = authHeader.split(' ')[1];

    if (!apiKey) {
      return res.status(401).json({ error: 'Missing API key' });
    }

    // Validate the API key based on the service type
    switch (service) {
      case ServiceType.PROCESSES:
        if (apiKey !== process.env.PROCESSES_API_KEY) {
          return res.status(403).json({ error: 'Forbidden' });
        }
        break;
      default:
        return res.status(403).json({ error: 'Unsupported service type' });
    }

    // If all checks pass, proceed to the next middleware or route handler
    next();
  }
}
