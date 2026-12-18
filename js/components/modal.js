(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function getRefs() {
    return {
      root: document.getElementById('modal-root'),
      title: document.getElementById('modal-title'),
      body: document.getElementById('modal-body'),
      footer: document.getElementById('modal-footer')
    };
  }

  function close() {
    var refs = getRefs();
    refs.root.hidden = true;
    refs.body.innerHTML = '';
    refs.footer.innerHTML = '';
  }

  function open(opts) {
    var refs = getRefs();
    refs.title.textContent = opts.title || 'แจ้งเตือน';
    refs.body.innerHTML = opts.bodyHtml || '';
    refs.footer.innerHTML = '';

    (opts.buttons || [{ label: 'ปิด', variant: 'btn--outline', onClick: close }]).forEach(function (btnDef) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (btnDef.variant || 'btn--outline');
      btn.textContent = btnDef.label;
      btn.addEventListener('click', function () {
        if (btnDef.onClick) btnDef.onClick();
        if (btnDef.autoClose !== false) close();
      });
      refs.footer.appendChild(btn);
    });

    refs.root.hidden = false;
  }

  function confirm(opts) {
    open({
      title: opts.title || 'ยืนยันการทำรายการ',
      bodyHtml: opts.bodyHtml || '',
      buttons: [
        { label: opts.cancelLabel || 'ยกเลิก', variant: 'btn--outline' },
        {
          label: opts.confirmLabel || 'ยืนยัน (โหมดจำลอง)',
          variant: opts.confirmVariant || 'btn--primary',
          onClick: opts.onConfirm
        }
      ]
    });
  }

  function toast(message, variant) {
    var container = document.getElementById('toast-container');
    if (!container) return;

    var el = document.createElement('div');
    el.className = 'toast' + (variant ? ' toast--' + variant : '');
    el.setAttribute('role', 'status');

    var span = document.createElement('span');
    span.textContent = message;

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn--sm btn--ghost';
    closeBtn.style.color = '#fff';
    closeBtn.style.minHeight = '24px';
    closeBtn.style.padding = '0 6px';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'ปิดข้อความ');
    closeBtn.addEventListener('click', function () {
      el.remove();
    });

    el.appendChild(span);
    el.appendChild(closeBtn);
    container.appendChild(el);

    setTimeout(function () {
      if (el.parentNode) el.remove();
    }, 4500);
  }

  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest('[data-modal-close]')) {
      close();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  App.Modal = {
    open: open,
    close: close,
    confirm: confirm,
    toast: toast
  };
})(window);
