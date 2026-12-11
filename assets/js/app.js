/**
 * Bogemia B2B Partners Landing — Interactive UI, Role Tabs, Swipe Gallery,
 * 5-Step B2B Partner Quiz, Callback Modal & Verified Lead Delivery
 */
(function () {
  'use strict';

  var GATEWAY_URL = './send-lead.php';
  // Вставити окремий Make.com webhook для B2B-лендінгу Bogemia -> Bitrix24 (джерело: «B2B Лендінг Партнери»)
  var MAKE_WEBHOOK_URL = '';
  var SITE_KEY = 'bogemia_b2b_partners';

  /* 0. Ad Attribution (UTM / ttclid / fbclid / gclid) & Phone Click Analytics */
  var TRACKED_PARAMS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'ttclid',
    'fbclid',
    'gclid'
  ];

  function captureUtmParams() {
    try {
      var sp = new URLSearchParams(window.location.search);
      var existingRaw = sessionStorage.getItem('bogemia_b2b_utm');
      var stored = existingRaw ? JSON.parse(existingRaw) : {};
      var updated = false;

      TRACKED_PARAMS.forEach(function (k) {
        var v = sp.get(k);
        if (v) {
          stored[k] = v;
          updated = true;
        }
      });

      if (!stored.landing_page) {
        stored.landing_page = window.location.pathname + window.location.search;
        updated = true;
      }
      if (!stored.referrer && document.referrer) {
        stored.referrer = document.referrer;
        updated = true;
      }
      if (updated) {
        sessionStorage.setItem('bogemia_b2b_utm', JSON.stringify(stored));
      }
    } catch (_) {}
  }

  function getStoredUtm() {
    try {
      var raw = sessionStorage.getItem('bogemia_b2b_utm');
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  captureUtmParams();

  document.querySelectorAll('a[href^="tel:"]').forEach(function (telLink) {
    telLink.addEventListener('click', function () {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'click_phone',
        phone_number: telLink.getAttribute('href')
      });
    });
  });

  /* 1. Mobile Burger Menu */
  var burgerBtn = document.querySelector('.burger-btn');
  var mobileNav = document.querySelector('.mobile-nav');
  if (burgerBtn && mobileNav) {
    burgerBtn.addEventListener('click', function () {
      var isOpen = mobileNav.classList.toggle('open');
      burgerBtn.setAttribute('aria-expanded', String(isOpen));
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 2. Interactive Object Gallery + Touch Swipe + Lightbox */
  var mainImgWrap = document.querySelector('.product-main-image');
  var mainImg = document.querySelector('.product-main-image img');
  var mainLink = document.querySelector('.product-main-image a.lightbox');
  var galleryCaption = document.getElementById('heroGalleryCaption');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.gallery-thumb'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.gallery-dot'));
  var lightboxModal = document.getElementById('lightboxModal');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var activeSlideIdx = 0;

  function setGallerySlide(idx) {
    if (!thumbs.length) return;
    activeSlideIdx = (idx + thumbs.length) % thumbs.length;
    var thumb = thumbs[activeSlideIdx];
    var fullSrc = thumb.getAttribute('data-full');
    var altText = thumb.getAttribute('data-alt') || '';
    var captionText = thumb.getAttribute('data-caption') || altText;

    if (mainImg && fullSrc) {
      mainImg.src = fullSrc;
      mainImg.alt = altText;
    }
    if (mainLink && fullSrc) {
      mainLink.href = fullSrc;
    }
    if (galleryCaption && captionText) {
      galleryCaption.textContent = captionText;
    }

    thumbs.forEach(function (t, i) {
      t.classList.toggle('active', i === activeSlideIdx);
    });
    dots.forEach(function (d, i) {
      d.classList.toggle('active', i === activeSlideIdx);
    });
  }

  thumbs.forEach(function (thumb, idx) {
    thumb.addEventListener('click', function (e) {
      e.preventDefault();
      setGallerySlide(idx);
    });
  });

  dots.forEach(function (dot, idx) {
    dot.addEventListener('click', function () {
      setGallerySlide(idx);
    });
  });

  if (mainImgWrap && thumbs.length > 1) {
    var touchStartX = 0;
    var swiped = false;
    mainImgWrap.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        swiped = false;
      }
    }, { passive: true });

    mainImgWrap.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) {
        swiped = true;
        setGallerySlide(dx < 0 ? activeSlideIdx + 1 : activeSlideIdx - 1);
      }
    }, { passive: true });

    if (mainLink) {
      mainLink.addEventListener('click', function (e) {
        if (swiped) {
          e.preventDefault();
          swiped = false;
        }
      });
    }
  }

  if (mainLink && lightboxModal && lightboxImg) {
    mainLink.addEventListener('click', function (e) {
      e.preventDefault();
      lightboxImg.src = mainLink.getAttribute('href');
      lightboxImg.alt = mainImg ? mainImg.alt : 'Bogemia B2B';
      if (lightboxCaption && mainImg) {
        lightboxCaption.textContent = mainImg.alt;
      }
      lightboxModal.classList.add('show');
    });
  }

  /* 3. Partner Role Tabs & Lead Attribution Sync */
  var ROLE_LABELS = {
    installers: 'Фахівці з монтажу та інсталяції',
    project: 'Проєктанти і проєктно-монтажні компанії',
    dealers: 'Дилери та оптові партнери',
    dropshipping: 'Інтернет-магазини (Дропшипінг)'
  };

  var QUIZ_ROLE_MAP = {
    installers: 'Фахівець із монтажу та інсталяції',
    project: 'Проєктант або проєктно-монтажна компанія',
    dealers: 'Дилер або оптовий партнер',
    dropshipping: 'Інтернет-магазин (дропшипінг)'
  };

  var roleTabBtns = Array.prototype.slice.call(document.querySelectorAll('.role-tab-btn'));
  var rolePanels = Array.prototype.slice.call(document.querySelectorAll('.role-panel'));
  var selectedRoleKey = 'installers';
  var userManuallySelectedQuizRole = false;

  function syncRoleToForms(roleKey, forceQuizSync) {
    var roleLabel = ROLE_LABELS[roleKey] || ROLE_LABELS.installers;
    try {
      sessionStorage.setItem('bogemia_b2b_selected_role', roleLabel);
      sessionStorage.setItem('bogemia_b2b_selected_role_key', roleKey);
    } catch (_) {}

    document.querySelectorAll('input[name="selected_tab_role"]').forEach(function (inp) {
      inp.value = roleLabel;
    });

    var modalRoleSelect = document.getElementById('modalPartnerRole');
    if (modalRoleSelect && QUIZ_ROLE_MAP[roleKey]) {
      modalRoleSelect.value = QUIZ_ROLE_MAP[roleKey];
    }

    if ((forceQuizSync || !userManuallySelectedQuizRole) && QUIZ_ROLE_MAP[roleKey]) {
      var targetVal = QUIZ_ROLE_MAP[roleKey];
      document.querySelectorAll('input[name="q_role"]').forEach(function (radio) {
        if (radio.value === targetVal) {
          radio.checked = true;
        }
      });
    }
  }

  function activateRoleTab(roleKey, forceQuizSync) {
    if (!ROLE_LABELS[roleKey]) roleKey = 'installers';
    selectedRoleKey = roleKey;

    roleTabBtns.forEach(function (btn) {
      var isMatch = btn.getAttribute('data-role-tab') === roleKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    rolePanels.forEach(function (panel) {
      var isMatch = panel.getAttribute('data-role-panel') === roleKey;
      panel.classList.toggle('active', isMatch);
    });

    syncRoleToForms(roleKey, forceQuizSync);
  }

  roleTabBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-role-tab');
      activateRoleTab(key, true);
    });
  });

  document.querySelectorAll('[data-go-quiz-role]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-go-quiz-role') || selectedRoleKey;
      activateRoleTab(key, true);
      var quizSection = document.getElementById('quiz');
      if (quizSection) {
        quizSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  document.querySelectorAll('input[name="q_role"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      userManuallySelectedQuizRole = true;
    });
  });

  (function initRoleFromUrl() {
    try {
      var sp = new URLSearchParams(window.location.search);
      var roleParam = sp.get('role');
      var utmContent = (sp.get('utm_content') || '').toLowerCase();
      if (roleParam && ROLE_LABELS[roleParam]) {
        activateRoleTab(roleParam, true);
        return;
      }
      if (utmContent.indexOf('project') !== -1 || utmContent.indexOf('designer') !== -1 || utmContent.indexOf('angle_g') !== -1) {
        activateRoleTab('project', true);
        return;
      }
      if (utmContent.indexOf('dealer') !== -1) {
        activateRoleTab('dealers', true);
        return;
      }
      if (utmContent.indexOf('drop') !== -1) {
        activateRoleTab('dropshipping', true);
        return;
      }
    } catch (_) {}
    activateRoleTab('installers', false);
  })();

  /* 4. Scoped Math Anti-Spam Captcha */
  function initCaptcha(form) {
    var block = form.querySelector('.math-captcha');
    if (!block) return;
    var a = Math.floor(Math.random() * 8) + 1;
    var b = Math.floor(Math.random() * 8) + 1;
    form.dataset.captchaSum = String(a + b);
    var n1El = block.querySelector('.captcha-n1');
    var n2El = block.querySelector('.captcha-n2');
    var qEl = block.querySelector('.captcha-question');
    var inEl = block.querySelector('.captcha-ans, .captcha-input');
    if (n1El && n2El) {
      n1El.textContent = String(a);
      n2El.textContent = String(b);
    } else if (qEl) {
      qEl.innerHTML = 'Захист від спаму: скільки буде <span class="captcha-n1">' + a + '</span> + <span class="captcha-n2">' + b + '</span> ?';
    }
    if (inEl) {
      inEl.value = '';
    }
  }

  document.querySelectorAll('form.lead-form').forEach(initCaptcha);

  /* 5. Universal B2B Callback Modal */
  var universalModal = document.getElementById('universalModal');
  var modalTitle = document.getElementById('modalTitle');
  var modalHiddenSubject = document.getElementById('modalHiddenSubject');
  var modalHiddenDetails = document.getElementById('modalHiddenDetails');
  var modalPartnerRole = document.getElementById('modalPartnerRole');
  var modalNoteField = document.getElementById('modalCommentInput');
  var modalForm = document.getElementById('modalLeadForm');

  function openCallbackModal(customTitle, customNote, customRoleKey) {
    if (!universalModal) return;
    var roleText = customRoleKey && QUIZ_ROLE_MAP[customRoleKey]
      ? QUIZ_ROLE_MAP[customRoleKey]
      : (QUIZ_ROLE_MAP[selectedRoleKey] || 'Фахівець із монтажу та інсталяції');

    if (modalTitle) {
      modalTitle.textContent = customTitle || 'Сконтактувати з B2B-відділом Bogemia';
    }
    if (modalHiddenSubject) {
      modalHiddenSubject.value = customTitle || 'Запит на партнерство з кнопки «Сконтактувати з нами»';
    }
    if (modalHiddenDetails) {
      modalHiddenDetails.value = customNote || '';
    }
    if (modalPartnerRole) {
      modalPartnerRole.value = roleText;
    }
    if (modalNoteField) {
      modalNoteField.value = customNote || '';
    }
    if (modalForm) {
      var err = modalForm.querySelector('.form-error');
      if (err) err.classList.remove('visible');
      initCaptcha(modalForm);
    }
    universalModal.classList.add('show');
  }

  document.querySelectorAll('[data-callback]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var title = btn.getAttribute('data-callback-title') || '';
      var note = btn.getAttribute('data-callback-note') || '';
      var roleKey = btn.getAttribute('data-callback-role') || '';
      openCallbackModal(title, note, roleKey);
    });
  });

  document.querySelectorAll('.modal-close').forEach(function (closeBtn) {
    closeBtn.addEventListener('click', function () {
      var backdrop = closeBtn.closest('.modal-backdrop');
      if (backdrop) backdrop.classList.remove('show');
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) backdrop.classList.remove('show');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.show').forEach(function (b) {
        b.classList.remove('show');
      });
    }
  });

  /* 6. Interactive 5-Step B2B Partner Quiz */
  var quizSteps = Array.prototype.slice.call(document.querySelectorAll('.quiz-step'));
  var quizFill = document.querySelector('.quiz-progress-fill');
  var quizStepText = document.querySelector('.quiz-step-label');
  var quizHiddenSummary = document.getElementById('quizHiddenSummary');
  var quizSummaryList = document.getElementById('quizSummaryList');
  var currentQuizStep = 0;

  function getQuizData() {
    var roleInput = document.querySelector('input[name="q_role"]:checked');
    var equipInput = document.querySelector('input[name="q_equipment"]:checked');
    var argInput = document.querySelector('input[name="q_argument"]:checked');
    var volInput = document.querySelector('input[name="q_volume"]:checked');
    var regionInput = document.getElementById('quizRegionInput');

    var role = roleInput ? roleInput.value : 'Фахівець із монтажу та інсталяції';
    var equipment = equipInput ? equipInput.value : 'Увесь спектр систем ГВП та опалення';
    var argument = argInput ? argInput.value : 'Партнерський прайс і захист заробітку';
    var volume = volInput ? volInput.value : '1–3 об\'єкти на місяць';
    var region = regionInput ? regionInput.value.trim() : '';

    return {
      role: role,
      equipment: equipment,
      argument: argument,
      volume: volume,
      region: region || 'Не вказано (уточнити телефоном)'
    };
  }

  function renderQuizSummary() {
    var d = getQuizData();
    if (quizSummaryList) {
      quizSummaryList.innerHTML = '';
      var rows = [
        { k: 'Роль партнера', v: d.role },
        { k: 'Обладнання', v: d.equipment },
        { k: 'Головний пріоритет', v: d.argument },
        { k: 'Регіон / обсяг', v: d.region + ' · ' + d.volume }
      ];
      rows.forEach(function (r) {
        var li = document.createElement('li');
        var strong = document.createElement('strong');
        strong.textContent = r.k + ': ';
        li.appendChild(strong);
        li.appendChild(document.createTextNode(r.v));
        quizSummaryList.appendChild(li);
      });
    }
    if (quizHiddenSummary) {
      quizHiddenSummary.value = [
        '1. Роль партнера: ' + d.role,
        '2. Основне обладнання: ' + d.equipment,
        '3. Ключовий аргумент: ' + d.argument,
        '4. Регіон: ' + d.region,
        '5. Орієнтовний обсяг: ' + d.volume
      ].join('\n');
    }
  }

  function showQuizStep(idx) {
    if (!quizSteps.length) return;
    currentQuizStep = Math.max(0, Math.min(idx, quizSteps.length - 1));
    quizSteps.forEach(function (s, i) {
      s.classList.toggle('active', i === currentQuizStep);
    });
    var pct = Math.round(((currentQuizStep + 1) / quizSteps.length) * 100);
    if (quizFill) quizFill.style.width = pct + '%';
    if (quizStepText) {
      quizStepText.textContent = 'Крок ' + (currentQuizStep + 1) + ' із ' + quizSteps.length;
    }
    if (currentQuizStep === quizSteps.length - 1) {
      renderQuizSummary();
    }
  }

  document.querySelectorAll('[data-quiz-next]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showQuizStep(currentQuizStep + 1);
    });
  });

  document.querySelectorAll('[data-quiz-prev]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showQuizStep(currentQuizStep - 1);
    });
  });

  /* 7. Form Validation & Verified Gateway Submission -> success.html */
  function isPreviewEnvironment() {
    var host = (window.location.hostname || '').toLowerCase();
    return (
      window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.indexOf('.github.io') !== -1
    );
  }

  document.querySelectorAll('form.lead-form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = form.querySelector('.form-error');
      var nameInput = form.querySelector('input[name="client_name"]');
      var phoneInput = form.querySelector('input[name="client_phone"]');
      var captchaInput = form.querySelector('.captcha-ans, .captcha-input');
      var n1El = form.querySelector('.captcha-n1');
      var n2El = form.querySelector('.captcha-n2');

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';
      var digits = phoneVal.replace(/\D/g, '');
      var expectedSum = (n1El && n2El)
        ? String(Number(n1El.textContent) + Number(n2El.textContent))
        : (form.dataset.captchaSum || '');
      var givenSum = captchaInput ? captchaInput.value.trim() : '';

      if (nameVal.length < 2) {
        if (errEl) {
          errEl.textContent = "Будь ласка, вкажіть ваше ім'я.";
          errEl.classList.add('visible');
        }
        return;
      }
      if (digits.length < 9 || digits.length > 15) {
        if (errEl) {
          errEl.textContent = 'Будь ласка, введіть коректний номер телефону.';
          errEl.classList.add('visible');
        }
        return;
      }
      if (!givenSum || givenSum !== expectedSum) {
        if (errEl) {
          errEl.textContent = 'Невірна відповідь у захисті від спаму. Спробуйте ще раз.';
          errEl.classList.add('visible');
        }
        initCaptcha(form);
        return;
      }

      if (errEl) errEl.classList.remove('visible');

      var isQuizForm = form.id === 'b2bQuizForm';
      if (isQuizForm) {
        renderQuizSummary();
      }

      var subjectField = form.querySelector('input[name="form_subject"]');
      var detailsField = form.querySelector('input[name="order_details"]');
      var tabRoleField = form.querySelector('input[name="selected_tab_role"]');
      var channelField = form.querySelector('input[name="contact_channel"]:checked');
      var submitBtn = form.querySelector('button[type="submit"]');

      var subject = subjectField ? subjectField.value : 'B2B-заявка партнера Bogemia';
      var channel = channelField ? channelField.value : 'Телефонний дзвінок';
      var selectedTabRole = tabRoleField && tabRoleField.value ? tabRoleField.value : (ROLE_LABELS[selectedRoleKey] || '');
      var utmData = getStoredUtm();

      var partnerRole = '';
      var equipmentFocus = '';
      var keyArgument = '';
      var region = '';
      var monthlyVolume = '';
      var companyTg = '';

      if (isQuizForm) {
        var qd = getQuizData();
        var compInput = document.getElementById('quizCompanyInput');
        partnerRole = qd.role;
        equipmentFocus = qd.equipment;
        keyArgument = qd.argument;
        region = qd.region;
        monthlyVolume = qd.volume;
        companyTg = compInput ? compInput.value.trim() : '';
      } else {
        var modalRoleEl = document.getElementById('modalPartnerRole');
        var modalRegionEl = document.getElementById('modalRegionInput');
        var modalCommentEl = document.getElementById('modalCommentInput');
        partnerRole = modalRoleEl ? modalRoleEl.value : selectedTabRole;
        region = modalRegionEl ? modalRegionEl.value.trim() : '';
        companyTg = modalCommentEl ? modalCommentEl.value.trim() : '';
        keyArgument = 'Пряме звернення через кнопку «Сконтактувати з нами»';
      }

      var rawDetails = detailsField ? detailsField.value : '';
      var utmParts = TRACKED_PARAMS
        .filter(function (k) { return Boolean(utmData[k]); })
        .map(function (k) { return k + '=' + utmData[k]; });

      var messageBlocks = [
        'Джерело CRM: B2B Лендінг Партнери',
        "Зручний спосіб зв'язку: " + channel,
        'Роль партнера: ' + (partnerRole || '-'),
        'Обрана вкладка ролі: ' + (selectedTabRole || '-')
      ];
      if (equipmentFocus) messageBlocks.push('Обладнання: ' + equipmentFocus);
      if (keyArgument) messageBlocks.push('Ключовий аргумент: ' + keyArgument);
      if (region) messageBlocks.push('Регіон: ' + region);
      if (monthlyVolume) messageBlocks.push('Обсяг об\'єктів: ' + monthlyVolume);
      if (companyTg) messageBlocks.push('Компанія / коментар: ' + companyTg);
      if (rawDetails && !isQuizForm) messageBlocks.push(rawDetails);
      if (utmParts.length) messageBlocks.push('Мітки реклами: ' + utmParts.join(' | '));

      var payload = {
        site_id: SITE_KEY,
        source_label: 'B2B Лендінг Партнери',
        subject: subject,
        name: nameVal,
        phone: phoneVal,
        channel: channel,
        partner_role: partnerRole,
        selected_tab_role: selectedTabRole,
        equipment_focus: equipmentFocus,
        key_argument: keyArgument,
        region: region,
        monthly_volume: monthlyVolume,
        company_tg: companyTg,
        message: messageBlocks.join('\n'),
        utm: utmData
      };

      var origBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Надсилаємо...';
      }

      function postOnce() {
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
        var hasMakeWebhook = Boolean(MAKE_WEBHOOK_URL && MAKE_WEBHOOK_URL.indexOf('http') === 0);
        var host = (window.location.hostname || '').toLowerCase();
        var isStaticGithubPreview = host.indexOf('.github.io') !== -1 || window.location.protocol === 'file:';

        if (!hasMakeWebhook && isStaticGithubPreview) {
          if (timer) clearTimeout(timer);
          return Promise.resolve({ mode: 'preview' });
        }

        var sendToPhp = fetch(GATEWAY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (resp) {
          if (!resp.ok) return { ok: false, status: resp.status };
          return resp.json().then(function (json) {
            return { ok: Boolean(json && json.success), status: resp.status };
          }).catch(function () {
            return { ok: false, status: resp.status };
          });
        }).catch(function () {
          return { ok: false, status: 0 };
        });

        var sendToMake = hasMakeWebhook
          ? fetch(MAKE_WEBHOOK_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              signal: ctrl ? ctrl.signal : undefined
            }).then(function (resp) {
              return { ok: resp.ok, status: resp.status };
            }).catch(function () {
              return { ok: false, status: 0 };
            })
          : Promise.resolve({ ok: false, skipped: true });

        return Promise.all([sendToPhp, sendToMake]).then(function (results) {
          if (timer) clearTimeout(timer);
          var phpRes = results[0] || {};
          var makeRes = results[1] || {};
          if (phpRes.ok || makeRes.ok) {
            return { mode: 'live' };
          }
          if (!hasMakeWebhook && isPreviewEnvironment()) {
            return { mode: 'preview' };
          }
          throw new Error('SUBMIT_FAILED');
        }).catch(function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
      }

      postOnce()
        .catch(function () {
          return postOnce();
        })
        .then(function (res) {
          try {
            payload.lead_id = 'b2b_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            payload.delivery_mode = res && res.mode ? res.mode : 'live';
            sessionStorage.setItem('bogemia_b2b_last_lead', JSON.stringify(payload));
          } catch (_) {}
          window.location.href = './success.html';
        })
        .catch(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origBtnText;
          }
          if (errEl) {
            errEl.innerHTML = 'Тимчасовий збій з\'єднання — заявку ще не надіслано. Натисніть кнопку повторно або зателефонуйте нам: <a href="tel:+380676525300"><strong>+38 (067) 652-53-00</strong></a>.';
            errEl.classList.add('visible');
          }
        });
    });
  });
})();
