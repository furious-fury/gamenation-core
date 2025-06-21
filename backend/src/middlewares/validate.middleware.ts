import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

type SchemaType<T extends z.ZodType> = z.infer<T>;

export const validate = <T extends z.ZodType>(
  schema: T
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate request body against the schema
      const validatedData = await schema.parseAsync(req.body);
      
      // Replace the request body with the validated data
      req.body = validatedData;
      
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
