export function notFound(req, res, next) {
    const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
    err.status = 404;
    err.code = 'NotFound';
    next(err);
}