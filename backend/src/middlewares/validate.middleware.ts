import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

export const validate = <T extends z.ZodType>(
  schema: T,
  source: 'body' | 'query' = 'body'
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate the request body or query string against the schema, and
      // replace it with the validated data
      req[source] = await schema.parseAsync(req[source]);
      
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        // Format Zod validation errors
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        
        return res.status(400).json({
          message: 'Validation failed',
          errors: formattedErrors,
        });
      }
      
      // Pass other errors to the error handler
      next(error);
    }
  };
}
