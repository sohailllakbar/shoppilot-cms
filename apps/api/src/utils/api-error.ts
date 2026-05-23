export type ValidationErrorDetail = {
  field: string;
  message: string;
};

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: ValidationErrorDetail[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}
