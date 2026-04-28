"use strict";

/**
 * Success response
 */
function success(res, data = null, message = "Success", statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Error response
 */
function fail(res, message = "Error", statusCode = 400) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

/**
 * Paginated response
 */
function paginated(res, data = [], pagination = {}, message = "Success") {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
}

module.exports = {
  success,
  fail,
  paginated,
};