const { ApiError } = require('./errorMiddleware');

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, `Role '${req.user.role}' is not authorized to access this route.`);
    }
    next();
  };
};

module.exports = { authorize };
