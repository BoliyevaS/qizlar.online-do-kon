'use strict';

// Kutilgan (foydalanuvchiga ko'rsatiladigan) xatolar uchun klass.
// Markaziy error handler status va xabarni javobga aylantiradi.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const badRequest = (msg, details) => new HttpError(400, msg, details);
const unauthorized = (msg = 'Avtorizatsiya talab qilinadi') => new HttpError(401, msg);
const notFound = (msg = 'Topilmadi') => new HttpError(404, msg);
const conflict = (msg, details) => new HttpError(409, msg, details);

module.exports = { HttpError, badRequest, unauthorized, notFound, conflict };
