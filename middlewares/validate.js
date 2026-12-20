function validate(schema) {
  return (req, res, next) => {
    const source = req.body || {};
    const errors = {};
    const clean = {};

    for (const [field, rules] of Object.entries(schema)) {
      const rawValue = source[field];
      const strValue = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();

      if (strValue === '') {
        if (rules.required) {
          errors[field] = `${rules.label || field} is required`;
        } else if (rules.default !== undefined) {
          clean[field] = rules.default;
        }
        continue;
      }

      if (rules.type === 'string') {
        if (rules.min !== undefined && strValue.length < rules.min) {
          errors[field] = `${rules.label || field} must be at least ${rules.min} characters`;
        } else if (rules.max !== undefined && strValue.length > rules.max) {
          errors[field] = `${rules.label || field} must be at most ${rules.max} characters`;
        } else {
          clean[field] = strValue;
        }
      } else if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(strValue);
        if (!Number.isFinite(num) || (rules.type === 'integer' && !Number.isInteger(num))) {
          errors[field] = `${rules.label || field} must be a valid ${rules.type}`;
        } else if (rules.min !== undefined && num < rules.min) {
          errors[field] = `${rules.label || field} must be at least ${rules.min}`;
        } else if (rules.max !== undefined && num > rules.max) {
          errors[field] = `${rules.label || field} must be at most ${rules.max}`;
        } else {
          clean[field] = num;
        }
      } else if (rules.type === 'date') {
        const timestamp = Date.parse(strValue);
        if (Number.isNaN(timestamp) || !/^\d{4}-\d{2}-\d{2}$/.test(strValue)) {
          errors[field] = `${rules.label || field} must be a valid date (YYYY-MM-DD)`;
        } else {
          clean[field] = strValue;
        }
      } else if (rules.type === 'enum') {
        if (!rules.values.includes(strValue)) {
          errors[field] = `${rules.label || field} must be one of: ${rules.values.join(', ')}`;
        } else {
          clean[field] = strValue;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.details = errors;
      err.values = source;
      return next(err);
    }

    req.validated = clean;
    next();
  };
}

module.exports = validate;