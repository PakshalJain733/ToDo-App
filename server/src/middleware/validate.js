const AppError = require('../utils/AppError');

/**
 * Validates req.body, req.query, and/or req.params against Zod schemas.
 * Replaces the parsed target with the sanitized Zod output so unknown keys
 * are stripped and types are coerced strictly.
 */
function validate(schemas) {
  return (req, _res, next) => {
    const errors = [];

    for (const source of ['params', 'query', 'body']) {
      if (!schemas[source]) continue;
      const result = schemas[source].safeParse(req[source]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length ? issue.path.join('.') : source,
            message: issue.message,
          });
        }
      } else {
        req[source] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError(400, errors[0].message, 'VALIDATION_ERROR', errors));
    }

    next();
  };
}

module.exports = validate;
