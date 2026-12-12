'use strict';

const { badRequest } = require('./http-error');

const PHONE_RE = /^\+998\d{9}$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// "+998 (90) 123-45-67" -> "+998901234567"
function normalizePhone(value) {
  if (typeof value !== 'string') return '';
  let digits = value.replace(/[\s()\-]/g, '');
  if (/^998\d{9}$/.test(digits)) digits = '+' + digits;
  return digits;
}

// Lotin o'zbek matnidan URL uchun slug: "Ko'k sirg'alar" -> "kok-sirgalar"
function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['`ʻʼ‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '');
}

// Maydonlarni tekshiradi va xatolarni yig'adi; oxirida hammasini bitta 400 javobda qaytaradi.
class Validator {
  constructor(source) {
    this.src = source && typeof source === 'object' ? source : {};
    this.errors = {};
  }

  fail(field, message) {
    if (!this.errors[field]) this.errors[field] = message;
  }

  string(field, { required = false, min = 0, max = 1000, label = field } = {}) {
    const raw = this.src[field];
    if (raw === undefined || raw === null || raw === '') {
      if (required) this.fail(field, `${label} kiritilishi shart`);
      return null;
    }
    if (typeof raw !== 'string') {
      this.fail(field, `${label} matn bo'lishi kerak`);
      return null;
    }
    const value = raw.trim();
    if (required && value.length === 0) this.fail(field, `${label} kiritilishi shart`);
    else if (value.length < min) this.fail(field, `${label} kamida ${min} belgi bo'lishi kerak`);
    else if (value.length > max) this.fail(field, `${label} ${max} belgidan oshmasligi kerak`);
    return value.length ? value : null;
  }

  int(field, { required = false, min = 0, max = 2_000_000_000, label = field } = {}) {
    const raw = this.src[field];
    if (raw === undefined || raw === null || raw === '') {
      if (required) this.fail(field, `${label} kiritilishi shart`);
      return null;
    }
    const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw;
    if (typeof n !== 'number' || !Number.isInteger(n)) {
      this.fail(field, `${label} butun son bo'lishi kerak`);
      return null;
    }
    if (n < min || n > max) {
      this.fail(field, `${label} ${min} va ${max} oralig'ida bo'lishi kerak`);
      return null;
    }
    return n;
  }

  bool(field, { defaultValue = false } = {}) {
    const raw = this.src[field];
    if (raw === undefined || raw === null) return defaultValue;
    if (typeof raw === 'boolean') return raw;
    if (raw === 'true' || raw === 1) return true;
    if (raw === 'false' || raw === 0) return false;
    this.fail(field, `${field} true yoki false bo'lishi kerak`);
    return defaultValue;
  }

  throwIfErrors(message = 'Ma\'lumotlar noto\'g\'ri') {
    if (Object.keys(this.errors).length) throw badRequest(message, this.errors);
  }
}

// URL dagi :id parametri uchun
function parseId(value) {
  const n = Number(value);
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(n) || n < 1) {
    throw badRequest('ID noto\'g\'ri');
  }
  return n;
}

module.exports = { Validator, normalizePhone, slugify, parseId, PHONE_RE, SLUG_RE };
