export function sendSuccess(res, data, status = 200) {
  return res.status(status).json({
    ok: true,
    data,
  });
}

export function sendError(res, status, message, details) {
  const payload = {
    ok: false,
    error: {
      message,
    },
  };

  if (details !== undefined) {
    payload.error.details = details;
  }

  return res.status(status).json(payload);
}
