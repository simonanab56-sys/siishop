"use strict";

/**
 * Extract pagination safely from query
 */
function getPagination(query = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);

  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || 20, 1),
    100
  );

  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    skip,
  };
}

/**
 * Build pagination response meta
 */
function buildPagination(total = 0, page = 1, limit = 20) {
  const pages = Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    pages,
    hasNext: page < pages,
    hasPrev: page > 1,
  };
}

module.exports = {
  getPagination,
  buildPagination,
};