import AppError from "../utils/AppError.js";

export const errorHandler = (err, req, res, next) => {
   err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  let error = { ...err };
  error.message = err.message;
  error.name = err.name;

  // 1. Mongoose bad ObjectId
  if (error.name === "CastError") {
    const message = `Invalid ${error.path}: ${error.value}.`;
    error = new AppError(message, 400);
  }

  // 2. Mongoose duplicate key
  if (error.code === 11000) {
    const value = err.errmsg ? err.errmsg.match(/(["'])(\\?.)*?\1/)[0] : "value";
    const message = `Duplicate field value: ${value}. Please use another value!`;
    error = new AppError(message, 400);
  }

  // 3. Mongoose validation error
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map((el) => el.message);
    const message = `Invalid input data. ${errors.join(". ")}`;
    error = new AppError(message, 400);
  }

  // 4. JWT errors
  if (error.name === "JsonWebTokenError") {
    error = new AppError("Invalid token. Please log in again!", 401);
  }
  if (error.name === "TokenExpiredError") {
    error = new AppError("Your token has expired! Please log in again.", 401);
  }

  if (process.env.NODE_ENV === "development") {
    console.error("Global Error (Dev):", err);
    res.status(error.statusCode).json({
      status: error.status,
      error: err,
      message: error.message,
      stack: err.stack,
    });
  } else {
    // Production: Don't leak error details for unknown errors
    if (error.isOperational) {
      res.status(error.statusCode).json({
        status: error.status,
        message: error.message,
      });
    } else {
      console.error("ERROR 💥", err);
      res.status(500).json({
        status: "error",
        message: "Something went very wrong!",
      });
    }
  }
}

// Custom Error Class (Optional but Recommended)
export class ErrorResponse extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}