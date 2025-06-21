
export class TooManyRequests extends Error {
  statusCode: number;
  
  constructor(message: string) {
    super(message);
    this.name = 'TooManyRequests';
    this.statusCode = 429;
    Error.captureStackTrace(this, this.constructor);
  }
}
