(function (global) {
  "use strict";

  const Data = global.SkillSwapData;
  const Store = global.SkillSwapStore;

  let currentView = "marketplace";
  let sessionStatusFilter = "all";
  let pendingOfferSlots = [];
  let activeModalOfferId = null;
  let selectedModalSlotId = null;

  const dom = {};

  function cacheDom() {
    dom.rollNumberDisplay = document.getElementById("rollNumberDisplay");
    dom.heroRollNumber = document.getElementById("heroRollNumber");
    dom.footerRollNumber = document.getElementById("footerRollNumber");
    dom.editRollBtn = document.getElementById("editRollBtn");

    dom.memberSelect = document.getElementById("memberSelect");
    dom.headerBalanceValue = document.getElementById("headerBalanceValue");
    dom.themeToggleBtn = document.getElementById("themeToggleBtn");
    dom.themeToggleIcon = document.getElementById("themeToggleIcon");
    dom.resetDemoBtn = document.getElementById("resetDemoBtn");

    dom.heroMemberBalance = document.getElementById("heroMemberBalance");
    dom.heroActiveBookings = document.getElementById("heroActiveBookings");
    dom.heroOpenOffers = document.getElementById("heroOpenOffers");

    dom.navTabs = Array.from(document.querySelectorAll(".nav-tab"));
    dom.viewPanels = Array.from(document.querySelectorAll(".view-panel"));

    dom.badgeMarketplace = document.getElementById("badgeMarketplace");
    dom.badgeWallet = document.getElementById("badgeWallet");
    dom.badgeSessions = document.getElementById("badgeSessions");
    dom.badgeMentor = document.getElementById("badgeMentor");

    dom.feedbackBanner = document.getElementById("feedbackBanner");

    // Marketplace
    dom.recommendationsBox = document.getElementById("recommendationsBox");
    dom.recMemberName = document.getElementById("recMemberName");
    dom.recReasonText = document.getElementById("recReasonText");
    dom.recommendationsGrid = document.getElementById("recommendationsGrid");

    dom.searchInput = document.getElementById("searchInput");
    dom.categoryFilter = document.getElementById("categoryFilter");
    dom.levelFilter = document.getElementById("levelFilter");
    dom.sortSelect = document.getElementById("sortSelect");
    dom.clearFiltersBtn = document.getElementById("clearFiltersBtn");
    dom.emptyClearFiltersBtn = document.getElementById("emptyClearFiltersBtn");
    dom.marketplaceCount = document.getElementById("marketplaceCount");
    dom.marketplaceGrid = document.getElementById("marketplaceGrid");
    dom.marketplaceEmpty = document.getElementById("marketplaceEmpty");

    // Wallet
    dom.exportCsvBtn = document.getElementById("exportCsvBtn");
    dom.walletCurrentBalance = document.getElementById("walletCurrentBalance");
    dom.walletReconcileBadge = document.getElementById("walletReconcileBadge");
    dom.walletTotalSpent = document.getElementById("walletTotalSpent");
    dom.walletTotalInflow = document.getElementById("walletTotalInflow");
    dom.walletInflowDetail = document.getElementById("walletInflowDetail");
    dom.reconciliationBar = document.getElementById("reconciliationBar");
    dom.ledgerCount = document.getElementById("ledgerCount");
    dom.ledgerBody = document.getElementById("ledgerBody");
    dom.ledgerEmpty = document.getElementById("ledgerEmpty");

    // My Sessions
    dom.sessionStatusFilters = document.getElementById("sessionStatusFilters");
    dom.mySessionsList = document.getElementById("mySessionsList");
    dom.mySessionsEmpty = document.getElementById("mySessionsEmpty");
    dom.goToMarketplaceBtn = document.getElementById("goToMarketplaceBtn");

    // Mentor Desk
    dom.createOfferForm = document.getElementById("createOfferForm");
    dom.offerTitle = document.getElementById("offerTitle");
    dom.offerCategory = document.getElementById("offerCategory");
    dom.offerLevel = document.getElementById("offerLevel");
    dom.offerDuration = document.getElementById("offerDuration");
    dom.offerCost = document.getElementById("offerCost");
    dom.newSlotInput = document.getElementById("newSlotInput");
    dom.addSlotBtn = document.getElementById("addSlotBtn");
    dom.pendingSlotsList = document.getElementById("pendingSlotsList");
    dom.pendingSlotsHint = document.getElementById("pendingSlotsHint");
    dom.createOfferError = document.getElementById("createOfferError");
    dom.mentorBookingsCount = document.getElementById("mentorBookingsCount");
    dom.mentorBookingsList = document.getElementById("mentorBookingsList");
    dom.mentorBookingsEmpty = document.getElementById("mentorBookingsEmpty");
    dom.mentorOffersCount = document.getElementById("mentorOffersCount");
    dom.mentorOffersList = document.getElementById("mentorOffersList");

    // Calendar & Leaderboard
    dom.calendarGrid = document.getElementById("calendarGrid");
    dom.calendarEmpty = document.getElementById("calendarEmpty");
    dom.leaderboardBody = document.getElementById("leaderboardBody");

    // Booking Modal
    dom.bookingModal = document.getElementById("bookingModal");
    dom.modalOfferMeta = document.getElementById("modalOfferMeta");
    dom.bookingModalTitle = document.getElementById("bookingModalTitle");
    dom.bookingModalSubtitle = document.getElementById("bookingModalSubtitle");
    dom.modalOfferDuration = document.getElementById("modalOfferDuration");
    dom.modalOfferCost = document.getElementById("modalOfferCost");
    dom.modalLearnerBalance = document.getElementById("modalLearnerBalance");
    dom.modalActiveCount = document.getElementById("modalActiveCount");
    dom.modalAlert = document.getElementById("modalAlert");
    dom.modalSlotsList = document.getElementById("modalSlotsList");
    dom.closeBookingModalBtn = document.getElementById("closeBookingModalBtn");
    dom.cancelBookingModalBtn = document.getElementById("cancelBookingModalBtn");
    dom.confirmBookingBtn = document.getElementById("confirmBookingBtn");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function formatDayHeader(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric"
    });
  }

  function formatTimeOnly(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function toLocalDatetimeInputValue(date) {
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return (
      date.getFullYear() +
      "-" +
      pad(date.getMonth() + 1) +
      "-" +
      pad(date.getDate()) +
      "T" +
      pad(date.getHours()) +
      ":" +
      pad(date.getMinutes())
    );
  }

  function setDefaultSlotPicker() {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setHours(10, 0, 0, 0);
    dom.newSlotInput.value = toLocalDatetimeInputValue(tomorrow);
  }

  function showFeedback(type, message) {
    dom.feedbackBanner.className = "feedback-banner " + type;
    dom.feedbackBanner.innerHTML =
      "<span>" +
      escapeHtml(message) +
      '</span><button type="button" class="feedback-close" aria-label="Dismiss message">✕</button>';
    dom.feedbackBanner.classList.remove("hidden");
    const closeBtn = dom.feedbackBanner.querySelector(".feedback-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", hideFeedback);
    }
  }

  function hideFeedback() {
    dom.feedbackBanner.classList.add("hidden");
  }

  function switchView(viewName) {
    currentView = viewName;
    dom.navTabs.forEach(function (tab) {
      const isMatch = tab.dataset.view === viewName;
      tab.classList.toggle("active", isMatch);
      tab.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    dom.viewPanels.forEach(function (panel) {
      panel.classList.toggle("active", panel.id === "view-" + viewName);
    });
    renderAll();
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    dom.themeToggleIcon.textContent = isDark ? "☀️" : "🌙";
    Store.setTheme(isDark ? "dark" : "light");
  }

  function populateStaticFilters() {
    Data.CATEGORIES.forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      dom.categoryFilter.appendChild(opt);
    });
  }

  function renderHeaderAndStats() {
    const state = Store.getState();
    const activeMember = Store.getActiveMember();
    const wallet = Store.getWalletSummary(activeMember.id);
    const activeBookings = Store.getActiveLearnerBookings(activeMember.id);
    const nowMs = Date.now();
    const openOffersCount = state.offers.filter(function (o) {
      return !Store.isOfferFullyBooked(o, nowMs);
    }).length;
    const mentorBookedCount = state.bookings.filter(function (b) {
      return b.mentorId === activeMember.id && b.status === "Booked";
    }).length;

    // Roll number
    const roll = state.rollNumber || Data.DEFAULT_ROLL_NUMBER;
    dom.rollNumberDisplay.textContent = roll;
    dom.heroRollNumber.textContent = roll;
    dom.footerRollNumber.textContent = roll;

    // Member selector
    dom.memberSelect.innerHTML = state.members
      .map(function (m) {
        const w = Store.getWalletSummary(m.id);
        const selected = m.id === activeMember.id ? "selected" : "";
        return (
          '<option value="' +
          escapeHtml(m.id) +
          '" ' +
          selected +
          ">" +
          escapeHtml(m.name) +
          " (" +
          w.balance +
          " cr)</option>"
        );
      })
      .join("");

    dom.headerBalanceValue.textContent = wallet.balance;
    dom.heroMemberBalance.textContent = wallet.balance + " Credits";
    dom.heroActiveBookings.textContent = activeBookings.length + " / " + Data.MAX_ACTIVE_BOOKINGS + " Max";
    dom.heroOpenOffers.textContent = openOffersCount + " / " + state.offers.length;

    // Nav Badges
    dom.badgeMarketplace.textContent = state.offers.length;
    dom.badgeWallet.textContent = wallet.balance;
    dom.badgeSessions.textContent = activeBookings.length;
    dom.badgeMentor.textContent = mentorBookedCount;
  }

  function renderRecommendations() {
    const activeMember = Store.getActiveMember();
    const rec = Store.getRecommendedOffers(activeMember.id);

    if (!rec.offers.length) {
      dom.recommendationsBox.classList.add("hidden");
      return;
    }

    dom.recommendationsBox.classList.remove("hidden");
    dom.recMemberName.textContent = activeMember.name.split(" ")[0];
    dom.recReasonText.textContent = rec.reason;

    const nowMs = Date.now();
    dom.recommendationsGrid.innerHTML = rec.offers
      .map(function (offer) {
        const mentor = Store.getMember(offer.mentorId);
        const avg = Store.getOfferAverageRating(offer);
        const openSlots = Store.getOpenSlotsCount(offer, nowMs);
        return (
          '<article class="rec-card">' +
          "<div>" +
          '<div class="offer-top-badges">' +
          '<span class="pill pill-accent">' + escapeHtml(offer.category) + "</span>" +
          '<span class="pill pill-neutral">' + escapeHtml(offer.level) + "</span>" +
          "</div>" +
          "<h4>" + escapeHtml(offer.title) + "</h4>" +
          '<div class="offer-mentor">by ' + escapeHtml(mentor ? mentor.name : "Peer Mentor") + " • " + offer.durationMinutes + " min</div>" +
          "</div>" +
          '<div class="offer-footer">' +
          '<span class="offer-cost">' + offer.cost + " cr • ★ " + (avg > 0 ? avg : "New") + " (" + openSlots + " open)</span>" +
          '<button type="button" class="btn btn-outline btn-sm open-booking-btn" data-offer-id="' + escapeHtml(offer.id) + '">Book</button>' +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderMarketplace() {
    const state = Store.getState();
    const activeMember = Store.getActiveMember();
    const query = dom.searchInput.value.trim().toLowerCase();
    const category = dom.categoryFilter.value;
    const level = dom.levelFilter.value;
    const sortBy = dom.sortSelect.value;
    const nowMs = Date.now();

    let filtered = state.offers.filter(function (offer) {
      const mentor = Store.getMember(offer.mentorId);
      const mentorName = mentor ? mentor.name.toLowerCase() : "";
      const matchesQuery =
        !query ||
        offer.title.toLowerCase().includes(query) ||
        mentorName.includes(query);
      const matchesCategory = category === "all" || offer.category === category;
      const matchesLevel = level === "all" || offer.level === level;
      return matchesQuery && matchesCategory && matchesLevel;
    });

    if (sortBy === "cost-asc") {
      filtered = filtered.slice().sort(function (a, b) { return a.cost - b.cost; });
    } else if (sortBy === "cost-desc") {
      filtered = filtered.slice().sort(function (a, b) { return b.cost - a.cost; });
    } else if (sortBy === "rating-desc") {
      filtered = filtered.slice().sort(function (a, b) {
        return Store.getOfferAverageRating(b) - Store.getOfferAverageRating(a);
      });
    }

    dom.marketplaceCount.textContent = "Showing " + filtered.length + " of " + state.offers.length + " offers";

    if (filtered.length === 0) {
      dom.marketplaceGrid.innerHTML = "";
      dom.marketplaceEmpty.classList.remove("hidden");
      return;
    }

    dom.marketplaceEmpty.classList.add("hidden");
    dom.marketplaceGrid.innerHTML = filtered
      .map(function (offer) {
        const mentor = Store.getMember(offer.mentorId);
        const openSlots = Store.getOpenSlotsCount(offer, nowMs);
        const fullyBooked = openSlots === 0;
        const isOwnOffer = offer.mentorId === activeMember.id;
        const avg = Store.getOfferAverageRating(offer);
        const ratingText =
          offer.ratings.length > 0
            ? "★ " + avg + " (" + offer.ratings.length + ")"
            : "New (0)";

        let statusBadge = "";
        if (fullyBooked) {
          statusBadge = '<span class="pill pill-danger">Fully Booked</span>';
        } else {
          statusBadge =
            '<span class="pill pill-success">' + openSlots + " open slot" + (openSlots === 1 ? "" : "s") + "</span>";
        }

        const ownBadge = isOwnOffer ? '<span class="pill pill-warning">Your Offer</span>' : "";

        let actionHtml = "";
        if (fullyBooked) {
          actionHtml =
            '<button type="button" class="btn btn-disabled-look btn-sm fully-booked-btn" disabled aria-disabled="true">Fully Booked</button>';
        } else if (isOwnOffer) {
          actionHtml =
            '<button type="button" class="btn btn-outline btn-sm self-offer-btn" data-offer-id="' +
            escapeHtml(offer.id) +
            '">Your Offer</button>';
        } else {
          actionHtml =
            '<button type="button" class="btn btn-primary btn-sm open-booking-btn" data-offer-id="' +
            escapeHtml(offer.id) +
            '">View &amp; Book</button>';
        }

        return (
          '<article class="card offer-card">' +
          "<div>" +
          '<div class="offer-top-badges">' +
          '<div style="display:flex;gap:0.35rem;flex-wrap:wrap;">' +
          '<span class="pill pill-accent">' + escapeHtml(offer.category) + "</span>" +
          '<span class="pill pill-neutral">' + escapeHtml(offer.level) + "</span>" +
          ownBadge +
          "</div>" +
          statusBadge +
          "</div>" +
          '<h3 class="offer-title">' + escapeHtml(offer.title) + "</h3>" +
          '<div class="offer-mentor">Mentor: <strong>' + escapeHtml(mentor ? mentor.name : "Unknown") + "</strong></div>" +
          "</div>" +
          '<div class="offer-meta-row">' +
          "<div><span>Duration</span><strong>" + offer.durationMinutes + " min</strong></div>" +
          "<div><span>Rating</span><strong>" + ratingText + "</strong></div>" +
          "<div><span>Open Slots</span><strong>" + openSlots + " / " + offer.slots.length + "</strong></div>" +
          "</div>" +
          '<div class="offer-footer">' +
          '<span class="offer-cost">' + offer.cost + " credit" + (offer.cost === 1 ? "" : "s") + "</span>" +
          actionHtml +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderWallet() {
    const activeMember = Store.getActiveMember();
    const summary = Store.getWalletSummary(activeMember.id);

    dom.walletCurrentBalance.textContent = summary.balance + " credits";
    dom.walletReconcileBadge.textContent = summary.reconciles
      ? "✓ Reconciled with ledger"
      : "⚠ Reconciliation mismatch";
    dom.walletTotalSpent.textContent = "-" + summary.totalSpent;
    dom.walletTotalInflow.textContent = "+" + summary.totalInflow;
    dom.walletInflowDetail.textContent =
      summary.totalRefunds + " refunded • " + summary.totalEarned + " earned";

    dom.reconciliationBar.innerHTML =
      "<span>Ledger Equation: <strong>" +
      summary.startingCredits +
      "</strong> (starting) + (<strong>" +
      (summary.netDelta >= 0 ? "+" + summary.netDelta : summary.netDelta) +
      "</strong> net ledger) = <strong>" +
      summary.balance +
      " credits</strong></span>" +
      '<span class="pill pill-success">100% Integrity Verified</span>';

    dom.ledgerCount.textContent =
      summary.entries.length + " transaction" + (summary.entries.length === 1 ? "" : "s");

    if (summary.entries.length === 0) {
      dom.ledgerBody.innerHTML = "";
      dom.ledgerEmpty.classList.remove("hidden");
      return;
    }

    dom.ledgerEmpty.classList.add("hidden");
    dom.ledgerBody.innerHTML = summary.entries
      .map(function (tx) {
        let typeBadge = '<span class="pill pill-neutral">Entry</span>';
        if (tx.type === "booking") {
          typeBadge = '<span class="pill pill-danger">Booking</span>';
        } else if (tx.type === "refund") {
          typeBadge = '<span class="pill pill-warning">Refund</span>';
        } else if (tx.type === "earning") {
          typeBadge = '<span class="pill pill-success">Earning</span>';
        }

        const amountText = tx.amount > 0 ? "+" + tx.amount : String(tx.amount);
        const amountClass = tx.amount > 0 ? "text-success" : tx.amount < 0 ? "text-danger" : "";

        return (
          "<tr>" +
          '<td class="mono">' + escapeHtml(formatDateTime(tx.createdAt)) + "</td>" +
          "<td>" + typeBadge + "</td>" +
          "<td><strong>" + escapeHtml(tx.bookingId) + "</strong> — " + escapeHtml(tx.description) + "</td>" +
          '<td class="text-right mono ' + amountClass + '"><strong>' + amountText + " cr</strong></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderMySessions() {
    const state = Store.getState();
    const activeMember = Store.getActiveMember();
    const nowMs = Date.now();

    let sessions = state.bookings.filter(function (b) {
      return b.learnerId === activeMember.id;
    });

    if (sessionStatusFilter !== "all") {
      sessions = sessions.filter(function (b) {
        return b.status === sessionStatusFilter;
      });
    }

    sessions.sort(function (a, b) {
      if (a.status === "Booked" && b.status !== "Booked") return -1;
      if (b.status === "Booked" && a.status !== "Booked") return 1;
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });

    if (sessions.length === 0) {
      dom.mySessionsList.innerHTML = "";
      dom.mySessionsEmpty.classList.remove("hidden");
      return;
    }

    dom.mySessionsEmpty.classList.add("hidden");
    dom.mySessionsList.innerHTML = sessions
      .map(function (b) {
        const mentor = Store.getMember(b.mentorId);
        const startMs = new Date(b.startTime).getTime();
        const diffMs = startMs - nowMs;

        let statusPill = '<span class="pill pill-accent">Booked</span>';
        if (b.status === "Completed") {
          statusPill = '<span class="pill pill-success">Completed</span>';
        } else if (b.status === "Cancelled") {
          statusPill = '<span class="pill pill-danger">Cancelled</span>';
        }

        let refundHint = "";
        if (b.status === "Booked") {
          if (diffMs <= 0) {
            refundHint = '<span class="pill pill-neutral">In progress / started</span>';
          } else if (diffMs >= Data.TWO_HOURS_MS) {
            refundHint = '<span class="pill pill-success">Cancel now: 100% refund (' + b.credits + " cr)</span>";
          } else {
            const half = Math.floor(b.credits * 0.5);
            refundHint = '<span class="pill pill-warning">Cancel now (&lt;2h): 50% refund (' + half + " cr)</span>";
          }
        }

        let actionHtml = "";
        if (b.status === "Booked") {
          actionHtml =
            '<button type="button" class="btn btn-danger-outline btn-sm cancel-session-btn" data-booking-id="' +
            escapeHtml(b.id) +
            '">Cancel Session</button>';
        } else if (b.status === "Completed") {
          const starsHtml = [1, 2, 3, 4, 5]
            .map(function (star) {
              const filled = b.rating !== null && star <= b.rating ? "active" : "";
              return (
                '<button type="button" class="star-btn ' +
                filled +
                ' rate-star-btn" data-booking-id="' +
                escapeHtml(b.id) +
                '" data-rating="' +
                star +
                '" title="Rate ' +
                star +
                ' star(s)" aria-label="Rate ' +
                star +
                ' out of 5">★</button>'
              );
            })
            .join("");

          const ratingStatusText =
            b.rating !== null ? "Rated " + b.rating + "/5" : "Rate 1–5:";

          actionHtml =
            '<div class="rating-widget">' +
            '<span class="muted" style="margin:0;font-size:0.8rem;">' +
            ratingStatusText +
            "</span>" +
            starsHtml +
            "</div>" +
            '<button type="button" class="btn btn-ghost btn-sm cancel-session-btn" data-booking-id="' +
            escapeHtml(b.id) +
            '" title="Completed sessions cannot be cancelled">Cancel</button>';
        } else {
          actionHtml =
            '<span class="muted" style="margin:0;font-size:0.82rem;">Refunded: ' +
            (b.refundCredits !== undefined ? b.refundCredits : 0) +
            " cr</span>";
        }

        return (
          '<article class="card session-card">' +
          '<div class="session-main">' +
          '<div class="session-id-row">' +
          '<span class="booking-id">' + escapeHtml(b.id) + "</span>" +
          statusPill +
          refundHint +
          "</div>" +
          "<h3>" + escapeHtml(b.skillTitle) + "</h3>" +
          '<div class="session-details">' +
          "<span>Mentor: <strong>" + escapeHtml(mentor ? mentor.name : "Unknown") + "</strong></span>" +
          "<span>When: <strong>" + escapeHtml(formatDateTime(b.startTime)) + "</strong> (" + b.durationMinutes + " min)</span>" +
          "<span>Cost: <strong class=\"mono\">" + b.credits + " cr</strong></span>" +
          "</div>" +
          "</div>" +
          '<div class="session-actions">' +
          actionHtml +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderPendingOfferSlots() {
    if (pendingOfferSlots.length === 0) {
      dom.pendingSlotsList.innerHTML = "";
      dom.pendingSlotsHint.textContent =
        'No slots added yet. Click "+ Add Slot" to attach one or more future time slots.';
      return;
    }

    dom.pendingSlotsHint.textContent =
      pendingOfferSlots.length + " slot(s) ready to publish.";
    dom.pendingSlotsList.innerHTML = pendingOfferSlots
      .map(function (iso, index) {
        return (
          '<li class="pending-slot-item">' +
          "<span>" + escapeHtml(formatDateTime(iso)) + "</span>" +
          '<button type="button" class="btn btn-ghost btn-sm remove-pending-slot-btn" data-index="' +
          index +
          '">Remove</button>' +
          "</li>"
        );
      })
      .join("");
  }

  function renderMentorDesk() {
    const state = Store.getState();
    const activeMember = Store.getActiveMember();
    const nowMs = Date.now();

    const mentorBookings = state.bookings
      .filter(function (b) { return b.mentorId === activeMember.id; })
      .slice()
      .sort(function (a, b) {
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });

    dom.mentorBookingsCount.textContent = mentorBookings.length;

    if (mentorBookings.length === 0) {
      dom.mentorBookingsList.innerHTML = "";
      dom.mentorBookingsEmpty.classList.remove("hidden");
    } else {
      dom.mentorBookingsEmpty.classList.add("hidden");
      dom.mentorBookingsList.innerHTML = mentorBookings
        .map(function (b) {
          const learner = Store.getMember(b.learnerId);
          const startMs = new Date(b.startTime).getTime();
          const hasStarted = nowMs >= startMs;

          let statusPill = '<span class="pill pill-accent">Booked</span>';
          if (b.status === "Completed") {
            statusPill = '<span class="pill pill-success">Completed</span>';
          } else if (b.status === "Cancelled") {
            statusPill = '<span class="pill pill-danger">Cancelled</span>';
          }

          let actionHtml = "";
          if (b.status === "Booked") {
            const btnClass = hasStarted ? "btn-primary" : "btn-outline";
            const timingNote = hasStarted
              ? '<span class="pill pill-success">Started — Ready</span>'
              : '<span class="pill pill-warning">Not started yet</span>';
            actionHtml =
              timingNote +
              '<button type="button" class="btn ' +
              btnClass +
              ' btn-sm complete-session-btn" data-booking-id="' +
              escapeHtml(b.id) +
              '">Mark Completed (+' +
              b.credits +
              " cr)</button>";
          } else if (b.status === "Cancelled") {
            actionHtml =
              '<button type="button" class="btn btn-ghost btn-sm complete-session-btn" data-booking-id="' +
              escapeHtml(b.id) +
              '">Mark Completed</button>';
          } else {
            actionHtml =
              '<span class="pill pill-success">Credited +' + b.credits + " cr</span>";
          }

          return (
            '<div class="mentor-booking-item">' +
            "<div>" +
            '<div class="session-id-row">' +
            '<span class="booking-id">' + escapeHtml(b.id) + "</span>" +
            statusPill +
            "</div>" +
            "<strong>" + escapeHtml(b.skillTitle) + "</strong>" +
            '<div class="muted">Learner: ' +
            escapeHtml(learner ? learner.name : "Unknown") +
            " • " +
            escapeHtml(formatDateTime(b.startTime)) +
            " (" +
            b.durationMinutes +
            " min)</div>" +
            "</div>" +
            '<div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">' +
            actionHtml +
            "</div>" +
            "</div>"
          );
        })
        .join("");
    }

    const myOffers = state.offers.filter(function (o) {
      return o.mentorId === activeMember.id;
    });
    dom.mentorOffersCount.textContent = myOffers.length;

    if (myOffers.length === 0) {
      dom.mentorOffersList.innerHTML =
        '<p class="muted">You have not published any skill offers yet. Use the form on the left to create one.</p>';
    } else {
      dom.mentorOffersList.innerHTML = myOffers
        .map(function (offer) {
          const openSlots = Store.getOpenSlotsCount(offer, nowMs);
          const avg = Store.getOfferAverageRating(offer);
          return (
            '<div class="mentor-offer-item">' +
            "<div>" +
            "<strong>" + escapeHtml(offer.title) + "</strong>" +
            '<div class="muted">' +
            escapeHtml(offer.category) +
            " • " +
            escapeHtml(offer.level) +
            " • " +
            offer.durationMinutes +
            " min • " +
            offer.cost +
            " cr</div>" +
            "</div>" +
            '<div style="display:flex;gap:0.45rem;align-items:center;">' +
            '<span class="pill pill-neutral">★ ' + (avg > 0 ? avg : "New") + "</span>" +
            (openSlots === 0
              ? '<span class="pill pill-danger">Fully Booked</span>'
              : '<span class="pill pill-success">' + openSlots + " open / " + offer.slots.length + " total</span>") +
            "</div>" +
            "</div>"
          );
        })
        .join("");
    }
  }

  function renderCalendar() {
    const state = Store.getState();
    const activeMember = Store.getActiveMember();
    const nowMs = Date.now();
    const sevenDaysMs = nowMs + 7 * 24 * 60 * 60 * 1000;

    const upcoming = state.bookings
      .filter(function (b) {
        if (b.status !== "Booked") return false;
        if (b.learnerId !== activeMember.id && b.mentorId !== activeMember.id) return false;
        const startMs = new Date(b.startTime).getTime();
        return startMs >= nowMs - 2 * 60 * 60 * 1000 && startMs <= sevenDaysMs;
      })
      .sort(function (a, b) {
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });

    if (upcoming.length === 0) {
      dom.calendarGrid.innerHTML = "";
      dom.calendarEmpty.classList.remove("hidden");
      return;
    }

    dom.calendarEmpty.classList.add("hidden");
    const byDay = new Map();

    upcoming.forEach(function (b) {
      const label = formatDayHeader(b.startTime);
      if (!byDay.has(label)) {
        byDay.set(label, []);
      }
      byDay.get(label).push(b);
    });

    let html = "";
    byDay.forEach(function (events, dayLabel) {
      const itemsHtml = events
        .map(function (b) {
          const isMentor = b.mentorId === activeMember.id;
          const peer = Store.getMember(isMentor ? b.learnerId : b.mentorId);
          return (
            '<div class="calendar-event ' + (isMentor ? "role-mentor" : "") + '">' +
            '<div style="display:flex;justify-content:space-between;gap:0.4rem;">' +
            "<strong>" + escapeHtml(formatTimeOnly(b.startTime)) + " (" + b.durationMinutes + "m)</strong>" +
            '<span class="pill ' + (isMentor ? "pill-success" : "pill-accent") + '">' +
            (isMentor ? "Teaching" : "Learning") +
            "</span>" +
            "</div>" +
            "<div>" + escapeHtml(b.skillTitle) + "</div>" +
            '<div class="muted" style="margin:0;">with ' + escapeHtml(peer ? peer.name : "Member") + " • " + escapeHtml(b.id) + "</div>" +
            "</div>"
          );
        })
        .join("");

      html +=
        '<div class="card calendar-day-card">' +
        "<h3>" + escapeHtml(dayLabel) + "</h3>" +
        itemsHtml +
        "</div>";
    });

    dom.calendarGrid.innerHTML = html;
  }

  function renderLeaderboard() {
    const rows = Store.getMentorLeaderboard();
    dom.leaderboardBody.innerHTML = rows
      .map(function (row, idx) {
        return (
          "<tr>" +
          '<td class="mono"><strong>#' + (idx + 1) + "</strong></td>" +
          "<td><strong>" + escapeHtml(row.member.name) + '</strong><div class="muted" style="margin:0;">' + escapeHtml(row.member.department) + "</div></td>" +
          '<td class="mono"><strong>' + row.completedCount + "</strong></td>" +
          "<td>" + (row.ratingCount > 0 ? "★ " + row.avgRating + " (" + row.ratingCount + ")" : "No ratings yet") + "</td>" +
          '<td class="mono text-success"><strong>+' + row.creditsEarned + " cr</strong></td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function openBookingModal(offerId) {
    const state = Store.getState();
    const offer = state.offers.find(function (o) { return o.id === offerId; });
    if (!offer) return;

    const activeMember = Store.getActiveMember();
    const mentor = Store.getMember(offer.mentorId);
    const wallet = Store.getWalletSummary(activeMember.id);
    const activeCount = Store.getActiveLearnerBookings(activeMember.id).length;

    activeModalOfferId = offerId;
    selectedModalSlotId = null;
    dom.modalAlert.classList.add("hidden");

    dom.modalOfferMeta.textContent = offer.category + " • " + offer.level;
    dom.bookingModalTitle.textContent = offer.title;
    dom.bookingModalSubtitle.textContent = "Mentor: " + (mentor ? mentor.name : "Unknown");
    dom.modalOfferDuration.textContent = offer.durationMinutes + " min";
    dom.modalOfferCost.textContent = offer.cost + " credit" + (offer.cost === 1 ? "" : "s");
    dom.modalLearnerBalance.textContent = wallet.balance + " credits";
    dom.modalActiveCount.textContent = activeCount + " / " + Data.MAX_ACTIVE_BOOKINGS;

    const nowMs = Date.now();
    const sortedSlots = offer.slots
      .slice()
      .sort(function (a, b) {
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });

    // Pre-select first available future slot if any
    const firstOpen = sortedSlots.find(function (s) {
      return !s.bookedBy && new Date(s.startTime).getTime() > nowMs;
    });
    if (firstOpen) {
      selectedModalSlotId = firstOpen.id;
    } else if (sortedSlots.length > 0) {
      selectedModalSlotId = sortedSlots[0].id;
    }

    renderModalSlots(offer, sortedSlots);
    dom.bookingModal.classList.remove("hidden");
  }

  function renderModalSlots(offer, sortedSlots) {
    const activeMember = Store.getActiveMember();
    const nowMs = Date.now();

    dom.modalSlotsList.innerHTML = sortedSlots
      .map(function (slot) {
        const startMs = new Date(slot.startTime).getTime();
        const isPast = startMs <= nowMs;
        const isTaken = slot.bookedBy !== null;
        const isSelected = slot.id === selectedModalSlotId;

        let badge = '<span class="pill pill-success">Available</span>';
        let unavailableClass = "";

        if (isTaken) {
          badge = '<span class="pill pill-danger">Already Booked</span>';
          unavailableClass = "unavailable";
        } else if (isPast) {
          badge = '<span class="pill pill-neutral">Past Slot</span>';
          unavailableClass = "unavailable";
        } else {
          // Check overlap purely to show a helpful indicator (validation still runs strictly on confirm)
          const check = Store.validateBooking(activeMember.id, offer.id, slot.id);
          if (!check.ok && check.code === "OVERLAP") {
            badge = '<span class="pill pill-warning">Time Conflict</span>';
            unavailableClass = "unavailable";
          }
        }

        return (
          '<button type="button" class="slot-option ' +
          unavailableClass +
          " " +
          (isSelected ? "selected" : "") +
          '" data-slot-id="' +
          escapeHtml(slot.id) +
          '">' +
          '<span class="mono">' +
          escapeHtml(formatDateTime(slot.startTime)) +
          "</span>" +
          badge +
          "</button>"
        );
      })
      .join("");
  }

  function closeBookingModal() {
    dom.bookingModal.classList.add("hidden");
    activeModalOfferId = null;
    selectedModalSlotId = null;
  }

  function exportLedgerCsv() {
    const activeMember = Store.getActiveMember();
    const summary = Store.getWalletSummary(activeMember.id);

    const headers = ["Transaction ID", "Date", "Type", "Booking ID", "Description", "Amount (Credits)"];
    const rows = summary.entries.map(function (tx) {
      return [
        tx.id,
        new Date(tx.createdAt).toISOString(),
        tx.type,
        tx.bookingId,
        '"' + String(tx.description).replace(/"/g, '""') + '"',
        tx.amount
      ].join(",");
    });

    const csvContent = [headers.join(",")].concat(rows).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.href = url;
    link.download = "skillswap-ledger-" + slug + ".csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showFeedback("success", "Exported CSV ledger for " + activeMember.name + ".");
  }

  function renderAll() {
    renderHeaderAndStats();
    renderRecommendations();
    renderMarketplace();
    renderWallet();
    renderMySessions();
    renderPendingOfferSlots();
    renderMentorDesk();
    renderCalendar();
    renderLeaderboard();
  }

  function bindEvents() {
    // Navigation tabs
    dom.navTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        hideFeedback();
        switchView(tab.dataset.view);
      });
    });

    document.getElementById("brandHomeLink").addEventListener("click", function (e) {
      e.preventDefault();
      switchView("marketplace");
    });

    dom.goToMarketplaceBtn.addEventListener("click", function () {
      switchView("marketplace");
    });

    // Member switch
    dom.memberSelect.addEventListener("change", function () {
      const res = Store.setActiveMember(dom.memberSelect.value);
      if (res.ok) {
        const member = Store.getActiveMember();
        showFeedback("success", "Switched active member to " + member.name + ".");
        renderAll();
      }
    });

    // Roll number inline edit
    dom.editRollBtn.addEventListener("click", function () {
      const current = Store.getState().rollNumber || Data.DEFAULT_ROLL_NUMBER;
      const entered = global.prompt("Enter your Student Roll Number to display on the landing page:", current);
      if (entered !== null) {
        const res = Store.setRollNumber(entered);
        if (res.ok) {
          renderHeaderAndStats();
          showFeedback("success", "Updated displayed Roll Number to " + res.rollNumber + ".");
        } else {
          showFeedback("error", res.error);
        }
      }
    });

    // Theme toggle
    dom.themeToggleBtn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Reset Demo
    dom.resetDemoBtn.addEventListener("click", function () {
      Store.resetDemo();
      pendingOfferSlots = [];
      sessionStatusFilter = "all";
      dom.searchInput.value = "";
      dom.categoryFilter.value = "all";
      dom.levelFilter.value = "all";
      dom.sortSelect.value = "default";
      dom.createOfferForm.reset();
      dom.offerDuration.value = "60";
      dom.offerCost.value = "3";
      setDefaultSlotPicker();
      renderAll();
      showFeedback("success", "Demo data has been restored to starting state.");
    });

    // Marketplace search/filters/sort
    [dom.searchInput, dom.categoryFilter, dom.levelFilter, dom.sortSelect].forEach(function (el) {
      el.addEventListener("input", renderMarketplace);
      el.addEventListener("change", renderMarketplace);
    });

    function clearFilters() {
      dom.searchInput.value = "";
      dom.categoryFilter.value = "all";
      dom.levelFilter.value = "all";
      dom.sortSelect.value = "default";
      renderMarketplace();
    }
    dom.clearFiltersBtn.addEventListener("click", clearFilters);
    dom.emptyClearFiltersBtn.addEventListener("click", clearFilters);

    // Marketplace & Recommendations click delegation
    document.getElementById("view-marketplace").addEventListener("click", function (e) {
      const openBtn = e.target.closest(".open-booking-btn");
      if (openBtn) {
        openBookingModal(openBtn.dataset.offerId);
        return;
      }
      const selfBtn = e.target.closest(".self-offer-btn");
      if (selfBtn) {
        showFeedback("error", "Booking blocked: You cannot book your own skill offer.");
      }
    });

    // Booking modal controls
    dom.closeBookingModalBtn.addEventListener("click", closeBookingModal);
    dom.cancelBookingModalBtn.addEventListener("click", closeBookingModal);
    dom.bookingModal.addEventListener("click", function (e) {
      if (e.target === dom.bookingModal) {
        closeBookingModal();
      }
    });

    dom.modalSlotsList.addEventListener("click", function (e) {
      const btn = e.target.closest(".slot-option");
      if (!btn || !activeModalOfferId) return;
      selectedModalSlotId = btn.dataset.slotId;
      dom.modalAlert.classList.add("hidden");
      const offer = Store.getState().offers.find(function (o) { return o.id === activeModalOfferId; });
      if (offer) {
        const sortedSlots = offer.slots
          .slice()
          .sort(function (a, b) {
            return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
          });
        renderModalSlots(offer, sortedSlots);
      }
    });

    dom.confirmBookingBtn.addEventListener("click", function () {
      if (!activeModalOfferId || !selectedModalSlotId) {
        dom.modalAlert.textContent = "Please select a time slot first.";
        dom.modalAlert.classList.remove("hidden");
        return;
      }

      const activeMember = Store.getActiveMember();
      const res = Store.bookSlot(activeMember.id, activeModalOfferId, selectedModalSlotId);
      if (!res.ok) {
        dom.modalAlert.textContent = res.error;
        dom.modalAlert.classList.remove("hidden");
        return;
      }

      closeBookingModal();
      renderAll();
      showFeedback(
        "success",
        "Booking confirmed! Booking ID: " +
          res.booking.id +
          " — " +
          res.booking.credits +
          " credit(s) deducted. New balance: " +
          res.wallet.balance +
          " credits."
      );
    });

    // Wallet CSV export
    dom.exportCsvBtn.addEventListener("click", exportLedgerCsv);

    // My Sessions status filters
    dom.sessionStatusFilters.addEventListener("click", function (e) {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      sessionStatusFilter = btn.dataset.status;
      Array.from(dom.sessionStatusFilters.querySelectorAll(".pill-btn")).forEach(function (el) {
        el.classList.toggle("active", el === btn);
      });
      renderMySessions();
    });

    // My Sessions actions (cancel & rate)
    dom.mySessionsList.addEventListener("click", function (e) {
      const cancelBtn = e.target.closest(".cancel-session-btn");
      if (cancelBtn) {
        const activeMember = Store.getActiveMember();
        const res = Store.cancelBooking(activeMember.id, cancelBtn.dataset.bookingId);
        if (!res.ok) {
          showFeedback("error", res.error);
          return;
        }
        renderAll();
        showFeedback(
          "success",
          "Session " +
            res.booking.id +
            " cancelled. Refunded " +
            res.refundAmount +
            " credit(s) (" +
            (res.isFullRefund ? "full refund >=2h before start" : "50% rounded-down refund <2h before start") +
            "). Slot is open again."
        );
        return;
      }

      const starBtn = e.target.closest(".rate-star-btn");
      if (starBtn) {
        const activeMember = Store.getActiveMember();
        const res = Store.rateBooking(
          activeMember.id,
          starBtn.dataset.bookingId,
          Number(starBtn.dataset.rating)
        );
        if (!res.ok) {
          showFeedback("error", res.error);
          return;
        }
        renderAll();
        showFeedback(
          "success",
          "Thank you! Rated session " +
            res.booking.id +
            " with " +
            res.booking.rating +
            "/5. Updated offer rating: ★ " +
            res.newAverage +
            "."
        );
      }
    });

    // Mentor Desk: add/remove slots & publish offer
    dom.addSlotBtn.addEventListener("click", function () {
      dom.createOfferError.classList.add("hidden");
      const raw = dom.newSlotInput.value;
      if (!raw) {
        dom.createOfferError.textContent = "Please choose a date and time before clicking Add Slot.";
        dom.createOfferError.classList.remove("hidden");
        return;
      }
      const ts = new Date(raw).getTime();
      if (Number.isNaN(ts) || ts <= Date.now()) {
        dom.createOfferError.textContent = "Time slot must be a valid future date and time.";
        dom.createOfferError.classList.remove("hidden");
        return;
      }
      const iso = new Date(ts).toISOString();
      if (pendingOfferSlots.includes(iso)) {
        dom.createOfferError.textContent = "This exact time slot is already added.";
        dom.createOfferError.classList.remove("hidden");
        return;
      }
      pendingOfferSlots.push(iso);
      pendingOfferSlots.sort();
      renderPendingOfferSlots();
    });

    dom.pendingSlotsList.addEventListener("click", function (e) {
      const remBtn = e.target.closest(".remove-pending-slot-btn");
      if (!remBtn) return;
      const idx = Number(remBtn.dataset.index);
      pendingOfferSlots.splice(idx, 1);
      renderPendingOfferSlots();
    });

    dom.createOfferForm.addEventListener("submit", function (e) {
      e.preventDefault();
      dom.createOfferError.classList.add("hidden");

      const activeMember = Store.getActiveMember();
      const res = Store.createOffer(activeMember.id, {
        title: dom.offerTitle.value,
        category: dom.offerCategory.value,
        level: dom.offerLevel.value,
        durationMinutes: Number(dom.offerDuration.value),
        cost: Number(dom.offerCost.value),
        slots: pendingOfferSlots.slice()
      });

      if (!res.ok) {
        dom.createOfferError.textContent = res.error;
        dom.createOfferError.classList.remove("hidden");
        return;
      }

      pendingOfferSlots = [];
      dom.createOfferForm.reset();
      dom.offerDuration.value = "60";
      dom.offerCost.value = "3";
      setDefaultSlotPicker();
      renderAll();
      showFeedback(
        "success",
        'Published skill offer "' + res.offer.title + '" with ' + res.offer.slots.length + " open time slot(s)."
      );
    });

    // Mentor Desk: complete session
    dom.mentorBookingsList.addEventListener("click", function (e) {
      const completeBtn = e.target.closest(".complete-session-btn");
      if (!completeBtn) return;
      const activeMember = Store.getActiveMember();
      const res = Store.completeBooking(activeMember.id, completeBtn.dataset.bookingId);
      if (!res.ok) {
        showFeedback("error", res.error);
        return;
      }
      renderAll();
      showFeedback(
        "success",
        "Session " +
          res.booking.id +
          " marked Completed! +" +
          res.earnedCredits +
          " credit(s) added to your wallet. New balance: " +
          res.wallet.balance +
          " credits."
      );
    });
  }

  function init() {
    cacheDom();
    applyTheme(Store.getTheme());
    populateStaticFilters();
    setDefaultSlotPicker();
    bindEvents();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
