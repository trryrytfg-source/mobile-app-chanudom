(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function clearFormErrors(form) {
    if (!form) return;
    form.querySelectorAll('.form-field.has-error').forEach(function (el) {
      el.classList.remove('has-error');
    });
    form.querySelectorAll('.form-error').forEach(function (el) {
      el.remove();
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function showFieldError(form, fieldName, message) {
    var input = form.querySelector('[name="' + fieldName + '"]');
    if (!input) return;
    var container = input.closest('.form-field');
    if (!container) return;

    container.classList.add('has-error');
    input.setAttribute('aria-invalid', 'true');

    var existing = container.querySelector('.form-error');
    if (existing) existing.remove();

    var err = document.createElement('div');
    err.className = 'form-error';
    err.setAttribute('role', 'alert');
    err.textContent = message;
    container.appendChild(err);
  }

  function validateForm(form, rules) {
    clearFormErrors(form);
    var errors = {};
    var firstInvalidInput = null;

    rules.forEach(function (rule) {
      var input = form.querySelector('[name="' + rule.field + '"]');
      if (!input) return;

      var val = input.type === 'checkbox'
        ? input.checked
        : (input.type === 'radio' ? getRadioValue(form, rule.field) : String(input.value || '').trim());

      for (var i = 0; i < rule.checks.length; i++) {
        var check = rule.checks[i];
        var msg = check(val, form);
        if (msg) {
          errors[rule.field] = msg;
          showFieldError(form, rule.field, msg);
          if (!firstInvalidInput) firstInvalidInput = input;
          break;
        }
      }
    });

    if (firstInvalidInput) {
      firstInvalidInput.focus();
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  function getRadioValue(form, name) {
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }

  App.Validator = {
    clearFormErrors: clearFormErrors,
    showFieldError: showFieldError,
    validateForm: validateForm,
    getRadioValue: getRadioValue,

    required: function (msg) {
      return function (val) {
        if (val === false || val === '' || val === null || val === undefined) {
          return msg || 'กรุณากรอกข้อมูลในช่องนี้';
        }
        return '';
      };
    },

    minLength: function (min, msg) {
      return function (val) {
        if (String(val).length < min) {
          return msg || ('กรุณากรอกอย่างน้อย ' + min + ' ตัวอักษร');
        }
        return '';
      };
    },

    positiveInt: function (msg) {
      return function (val) {
        var num = Number(val);
        if (!Number.isInteger(num) || num < 1) {
          return msg || 'กรุณาระบุจำนวนเป็นตัวเลขเต็มตั้งแต่ 1 ขึ้นไป';
        }
        return '';
      };
    },

    maxNumber: function (max, msg) {
      return function (val) {
        var num = Number(val);
        if (num > max) {
          return msg || ('จำนวนต้องไม่เกิน ' + max);
        }
        return '';
      };
    },

    dateNotBeforeField: function (otherField, msg) {
      return function (val, form) {
        var other = form.querySelector('[name="' + otherField + '"]');
        if (!other || !other.value || !val) return '';
        if (val < other.value) {
          return msg || 'วันที่ต้องไม่น้อยกว่าวันที่เริ่มต้น';
        }
        return '';
      };
    },

    dateNotBeforeValue: function (minIso, msg) {
      return function (val) {
        if (!val || !minIso) return '';
        if (val < minIso) {
          return msg || 'ไม่สามารถเลือกวันที่ย้อนหลังได้';
        }
        return '';
      };
    }
  };
})(window);
