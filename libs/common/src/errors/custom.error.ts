interface CustomErrorOptions {
  message: string;
  logMessage?: string;
  statusCode?: number;
}

export class CustomError extends Error {
  public statusCode: number;

  constructor(options: CustomErrorOptions) {
    const { message, statusCode = 500, logMessage } = options;
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }

    if (logMessage) {
      console.error(`[CustomError] ${message}`, logMessage);
    }
  }

  static badRequest(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 400, logMessage });
  }

  static unauthorized(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 401, logMessage });
  }

  static forbidden(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 403, logMessage });
  }

  static notFound(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 404, logMessage });
  }

  static conflict(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 409, logMessage });
  }

  static internalError(message: string, logMessage?: any): CustomError {
    return new CustomError({ message, statusCode: 500, logMessage });
  }
}
