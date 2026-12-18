(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  var routes = [];

  function roleHome(role) {
    if (role === 'staff') return '#/staff/home';
    if (role === 'admin') return '#/admin/home';
    return '#/borrower/home';
  }

  function matchRoute(hashPath) {
    var clean = hashPath.replace(/^#/, '') || '/login';
    var parts = clean.split('/').filter(Boolean);

    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      var rParts = r.pattern.split('/').filter(Boolean);
      if (rParts.length !== parts.length) continue;

      var params = {};
      var matched = true;
      for (var j = 0; j < rParts.length; j++) {
        if (rParts[j].charAt(0) === ':') {
          params[rParts[j].slice(1)] = decodeURIComponent(parts[j]);
        } else if (rParts[j] !== parts[j]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return { route: r, params: params, path: '/' + parts.join('/') };
      }
    }
    return null;
  }

  function navigate(hash) {
    if (global.location.hash === hash) {
      renderCurrentRoute();
    } else {
      global.location.hash = hash;
    }
  }

  function renderCurrentRoute() {
    var user = App.Store.getState().currentUser;
    var hash = global.location.hash || '#/login';
    var matched = matchRoute(hash);

    if (!matched) {
      navigate(user ? roleHome(user.role) : '#/login');
      return;
    }

    var route = matched.route;

    if (route.roles && route.roles.length > 0) {
      if (!user) {
        navigate('#/login');
        return;
      }
      if (route.roles.indexOf(user.role) === -1) {
        App.Modal.toast('คุณไม่มีสิทธิ์เข้าถึงหน้าจอนี้ ระบบได้นำกลับไปยังหน้าหลักตามบทบาทของคุณ', 'warning');
        navigate(roleHome(user.role));
        return;
      }
    } else if (route.guestOnly && user) {
      navigate(roleHome(user.role));
      return;
    }

    var mainEl = document.getElementById('main-content');
    App.LayoutUI.updateChrome({
      user: user,
      title: route.title,
      showBack: !!route.showBack,
      activeNav: route.activeNav || ''
    });

    mainEl.innerHTML = '';
    mainEl.classList.remove('is-entering');
    void mainEl.offsetWidth;
    mainEl.classList.add('is-entering');
    route.render(mainEl, matched.params);
    mainEl.scrollTop = 0;
    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  App.Router = {
    register: function (routeDef) {
      routes.push(routeDef);
    },
    navigate: navigate,
    roleHome: roleHome,
    start: function () {
      global.addEventListener('hashchange', renderCurrentRoute);
      renderCurrentRoute();
    },
    refresh: renderCurrentRoute
  };
})(window);
