import type { Context } from "hono";

export const HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const API_ERROR_CODE = {
  INVALID_CURSOR: "INVALID_CURSOR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
} as const;

const API_ERROR_STATUS_BY_CODE = {
  [API_ERROR_CODE.INVALID_CURSOR]: HTTP_STATUS.BAD_REQUEST,
  [API_ERROR_CODE.UNAUTHORIZED]: HTTP_STATUS.UNAUTHORIZED,
  [API_ERROR_CODE.FORBIDDEN]: HTTP_STATUS.FORBIDDEN,
  [API_ERROR_CODE.VALIDATION_ERROR]: HTTP_STATUS.UNPROCESSABLE_ENTITY,
  [API_ERROR_CODE.INTERNAL_SERVER_ERROR]: HTTP_STATUS.INTERNAL_SERVER_ERROR,
} as const;

const API_ERROR_STATUS_BY_CODE_SUFFIX = {
  _NOT_FOUND: HTTP_STATUS.NOT_FOUND,
  _CONFLICT: HTTP_STATUS.CONFLICT,
} as const;

type ApiErrorStatus =
  | (typeof API_ERROR_STATUS_BY_CODE)[keyof typeof API_ERROR_STATUS_BY_CODE]
  | (typeof API_ERROR_STATUS_BY_CODE_SUFFIX)[keyof typeof API_ERROR_STATUS_BY_CODE_SUFFIX];

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly details: unknown = null,
  ) {
    super(message);
  }

  get status(): ApiErrorStatus {
    return statusForCode(this.code);
  }
}

export function errorResponse(c: Context, error: unknown) {
  if (error instanceof ApiError) {
    return c.json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      error.status,
    );
  }

  console.error(error);

  return c.json(
    {
      error: {
        code: API_ERROR_CODE.INTERNAL_SERVER_ERROR,
        message: "Internal server error",
        details: null,
      },
    },
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
  );
}

export function notFound(code: string, message: string) {
  return new ApiError(code, message);
}

export function conflict(code: string, message: string, details: unknown = null) {
  return new ApiError(code, message, details);
}

export function invalidCursor(message: string) {
  return new ApiError(API_ERROR_CODE.INVALID_CURSOR, message);
}

export function unauthorized(message: string) {
  return new ApiError(API_ERROR_CODE.UNAUTHORIZED, message);
}

export function forbidden(message: string) {
  return new ApiError(API_ERROR_CODE.FORBIDDEN, message);
}

export function validationError(message: string, details: unknown = null) {
  return new ApiError(API_ERROR_CODE.VALIDATION_ERROR, message, details);
}

function statusForCode(code: string): ApiErrorStatus {
  if (code in API_ERROR_STATUS_BY_CODE) {
    return API_ERROR_STATUS_BY_CODE[code as keyof typeof API_ERROR_STATUS_BY_CODE];
  }

  const matchingSuffix = Object.keys(API_ERROR_STATUS_BY_CODE_SUFFIX).find((suffix) =>
    code.endsWith(suffix),
  ) as keyof typeof API_ERROR_STATUS_BY_CODE_SUFFIX | undefined;

  if (matchingSuffix) {
    return API_ERROR_STATUS_BY_CODE_SUFFIX[matchingSuffix];
  }

  return HTTP_STATUS.INTERNAL_SERVER_ERROR;
}
