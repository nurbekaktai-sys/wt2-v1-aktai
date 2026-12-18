export function errorHandler(err, req, res, next) {
    const status = err.status || 500;
    const isApi = req.originalUrl.startsWith('/api');

    if (status >= 500) {
        console.error(err.stack || err);
    }

    if (!isApi && status === 400 && err.fieldErrors) {
        const isEdit = Boolean(req.params?.id);
        return res.status(400).render('items/form', {
            title: isEdit ? 'Edit Loan' : 'New Loan',
            item: err.values || {},
            errors: err.fieldErrors,
            formError: err.message,
            isEdit,
            actionUrl: isEdit ? `/loans/${req.params.id}` : '/loans',
        });
    }

    if (isApi) {
        return res.status(status).json({
            error:
                status === 404
                    ? 'NotFound'
                    : status === 409
                        ? 'Conflict'
                        : status === 400
                            ? 'BadRequest'
                            : 'InternalServerError',
            message: status >= 500 ? 'Internal server error' : err.message,
            ...(err.fieldErrors ? { details: err.fieldErrors } : {}),
        });
    }

    res.status(status).render('error', {
        title: `Error ${status}`,
        status,
        message: status >= 500 ? 'Something went wrong on the server.' : err.message,
    });
}