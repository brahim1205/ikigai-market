import { ResponseCodes } from '../enums/responseCodes'

export class AppError extends Error {
  public readonly code: ResponseCodes
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly errors?: any

  constructor(
    message: string,
    code: ResponseCodes,
    statusCode: number = 500,
    isOperational: boolean = true,
    errors?: any
  ) {
    super(message)
    this.code = code
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.errors = errors

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message: string, errors: any[]) {
    super(message, ResponseCodes.VALIDATION_ERROR, 400, true, errors)
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string, code: ResponseCodes = ResponseCodes.UNAUTHORIZED) {
    super(message, code, 401, true)
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string, code: ResponseCodes = ResponseCodes.FORBIDDEN) {
    super(message, code, 403, true)
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code: ResponseCodes = ResponseCodes.NOT_FOUND) {
    super(message, code, 404, true)
  }
}