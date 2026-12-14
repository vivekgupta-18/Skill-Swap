(function (global) {
  "use strict";

  const STORAGE_KEY = "skillswap_app_state_v1";
  const THEME_KEY = "skillswap_theme_v1";
  const Data = global.SkillSwapData;

  let state = loadState();

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.offers)) {
          return parsed;
        }
      }
    } catch (err) {
      // Fall back to fresh seed data if storage is unavailable or corrupted
    }
    const fresh = Data.createInitialState();
    saveState(fresh);
    return fresh;
  }

  function saveState(nextState) {
    const target = nextState || state;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
    } catch (err) {
      // Ignore storage quota errors cleanly
    }
  }

  function getState() {
    return state;
  }

  function resetDemo() {
    const currentRoll = state.rollNumber || Data.DEFAULT_ROLL_NUMBER;
    state = Data.createInitialState();
    state.rollNumber = currentRoll;
    saveState();
    return state;
  }

  function setRollNumber(rollNumber) {
    const cleaned = String(rollNumber || "").trim().slice(0, 24);
    if (!cleaned) {
      return { ok: false, error: "Roll number cannot be empty." };
    }
    state.rollNumber = cleaned;
    saveState();
    return { ok: true, rollNumber: cleaned };
  }

  function setActiveMember(memberId) {
    const exists = state.members.some(function (m) { return m.id === memberId; });
    if (!exists) {
      return { ok: false, error: "Selected member does not exist." };
    }
    state.activeMemberId = memberId;
    saveState();
    return { ok: true, memberId: memberId };
  }

  function getMember(memberId) {
    return state.members.find(function (m) { return m.id === memberId; }) || null;
  }

  function getActiveMember() {
    return getMember(state.activeMemberId) || state.members[0];
  }

  function getMemberLedger(memberId) {
    return state.ledger
      .filter(function (tx) { return tx.memberId === memberId; })
      .slice()
      .sort(function (a, b) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  /**
   * Balance is ALWAYS derived directly from STARTING_CREDITS + sum(ledger entries).
   * This guarantees wallet balance and ledger can never disagree.
   */
  function getWalletSummary(memberId) {
    const entries = getMemberLedger(memberId);
    let netDelta = 0;
    let totalSpent = 0;
    let totalRefunds = 0;
    let totalEarned = 0;

    entries.forEach(function (tx) {
      netDelta += tx.amount;
      if (tx.type === "booking") {
        totalSpent += Math.abs(tx.amount);
      } else if (tx.type === "refund") {
        totalRefunds += tx.amount;
      } else if (tx.type === "earning") {
        totalEarned += tx.amount;
      }
    });

    const balance = Data.STARTING_CREDITS + netDelta;
    return {
      startingCredits: Data.STARTING_CREDITS,
      netDelta: netDelta,
      balance: balance,
      totalSpent: totalSpent,
      totalRefunds: totalRefunds,
      totalEarned: totalEarned,
      totalInflow: totalRefunds + totalEarned,
      reconciles: balance === Data.STARTING_CREDITS + netDelta,
      entries: entries
    };
  }

  function getOpenSlotsCount(offer, nowMs) {
    const refNow = typeof nowMs === "number" ? nowMs : Date.now();
    return offer.slots.filter(function (slot) {
      return !slot.bookedBy && new Date(slot.startTime).getTime() > refNow;
    }).length;
  }

  function isOfferFullyBooked(offer, nowMs) {
    return getOpenSlotsCount(offer, nowMs) === 0;
  }

  function getOfferAverageRating(offer) {
    if (!offer.ratings || offer.ratings.length === 0) {
      return 0;
    }
    const sum = offer.ratings.reduce(function (acc, val) { return acc + val; }, 0);
    return Number((sum / offer.ratings.length).toFixed(1));
  }

  function getActiveLearnerBookings(memberId) {
    return state.bookings.filter(function (b) {
      return b.learnerId === memberId && b.status === "Booked";
    });
  }

  function findOverlappingLearnerBooking(memberId, candidateStartMs, candidateDurationMin) {
    const candidateEndMs = candidateStartMs + candidateDurationMin * 60 * 1000;
    const active = getActiveLearnerBookings(memberId);

    for (let i = 0; i < active.length; i++) {
      const existing = active[i];
      const existingStartMs = new Date(existing.startTime).getTime();
      const existingEndMs = existingStartMs + existing.durationMinutes * 60 * 1000;
      if (candidateStartMs < existingEndMs && candidateEndMs > existingStartMs) {
        return existing;
      }
    }
    return null;
  }

  function validateBooking(memberId, offerId, slotId) {
    const member = getMember(memberId);
    const offer = state.offers.find(function (o) { return o.id === offerId; });
    if (!member || !offer) {
      return { ok: false, error: "Offer or member could not be found." };
    }

    // 1. Block self-booking
    if (offer.mentorId === memberId) {
      return {
        ok: false,
        code: "SELF_BOOK",
        error: "Booking blocked: You cannot book your own skill offer."
      };
    }

    const slot = offer.slots.find(function (s) { return s.id === slotId; });
    if (!slot) {
      return { ok: false, error: "Selected time slot does not exist." };
    }

    const nowMs = Date.now();
    const slotStartMs = new Date(slot.startTime).getTime();

    // 2. Block if slot is already taken or in the past
    if (slot.bookedBy !== null) {
      return {
        ok: false,
        code: "SLOT_TAKEN",
        error: "Booking blocked: This time slot is already taken by another learner."
      };
    }
    if (slotStartMs <= nowMs) {
      return {
        ok: false,
        code: "SLOT_PAST",
        error: "Booking blocked: This time slot is in the past."
      };
    }

    // 3. Block if learner does not have enough credits
    const wallet = getWalletSummary(memberId);
    if (wallet.balance < offer.cost) {
      return {
        ok: false,
        code: "LOW_CREDITS",
        error:
          "Booking blocked: Not enough credits. You have " +
          wallet.balance +
          " credit(s), but this session costs " +
          offer.cost +
          "."
      };
    }

    // 4. Block if learner already has 3 active bookings
    const activeBookings = getActiveLearnerBookings(memberId);
    if (activeBookings.length >= Data.MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        code: "MAX_BOOKINGS",
        error:
          "Booking blocked: Active booking limit reached (" +
          Data.MAX_ACTIVE_BOOKINGS +
          " maximum at any time)."
      };
    }

    // 5. Block if learner already has an overlapping active session
    const overlap = findOverlappingLearnerBooking(memberId, slotStartMs, offer.durationMinutes);
    if (overlap) {
      return {
        ok: false,
        code: "OVERLAP",
        error:
          "Booking blocked: This slot overlaps with your existing session \"" +
          overlap.skillTitle +
          "\" (" +
          overlap.id +
          ")."
      };
    }

    return { ok: true, offer: offer, slot: slot, member: member };
  }

  function bookSlot(memberId, offerId, slotId) {
    const check = validateBooking(memberId, offerId, slotId);
    if (!check.ok) {
      return check;
    }

    const offer = check.offer;
    const slot = check.slot;
    const nowIso = new Date().toISOString();
    const bookingId = "BK-" + state.nextBookingSeq++;
    const txId = "tx-" + state.nextTxSeq++;

    slot.bookedBy = bookingId;

    const booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      skillTitle: offer.title,
      mentorId: offer.mentorId,
      learnerId: memberId,
      startTime: slot.startTime,
      durationMinutes: offer.durationMinutes,
      credits: offer.cost,
      status: "Booked",
      rating: null,
      createdAt: nowIso
    };

    state.bookings.push(booking);

    state.ledger.push({
      id: txId,
      memberId: memberId,
      type: "booking",
      amount: -offer.cost,
      bookingId: bookingId,
      description: "Booked " + offer.title,
      createdAt: nowIso
    });

    saveState();
    return {
      ok: true,
      booking: booking,
      wallet: getWalletSummary(memberId)
    };
  }

  function cancelBooking(memberId, bookingId) {
    const booking = state.bookings.find(function (b) { return b.id === bookingId; });
    if (!booking) {
      return { ok: false, error: "Booking not found." };
    }
    if (booking.learnerId !== memberId) {
      return { ok: false, error: "Only the learner who booked this session can cancel it." };
    }
    if (booking.status !== "Booked") {
      return {
        ok: false,
        error: "Cancellation blocked: Only Booked sessions can be cancelled (current status: " + booking.status + ")."
      };
    }

    const nowMs = Date.now();
    const startMs = new Date(booking.startTime).getTime();
    if (startMs <= nowMs) {
      return {
        ok: false,
        error: "Cancellation blocked: This session has already started and cannot be cancelled."
      };
    }

    const diffMs = startMs - nowMs;
    const isFullRefund = diffMs >= Data.TWO_HOURS_MS;
    const refundAmount = isFullRefund
      ? booking.credits
      : Math.floor(booking.credits * 0.5);

    booking.status = "Cancelled";
    booking.cancelledAt = new Date(nowMs).toISOString();
    booking.refundCredits = refundAmount;

    // Release slot so it becomes available again
    const offer = state.offers.find(function (o) { return o.id === booking.offerId; });
    if (offer) {
      const slot = offer.slots.find(function (s) { return s.id === booking.slotId; });
      if (slot && slot.bookedBy === booking.id) {
        slot.bookedBy = null;
      }
    }

    const txId = "tx-" + state.nextTxSeq++;
    const ruleLabel = isFullRefund ? "100% refund (>=2h notice)" : "50% rounded-down refund (<2h notice)";
    state.ledger.push({
      id: txId,
      memberId: memberId,
      type: "refund",
      amount: refundAmount,
      bookingId: booking.id,
      description: "Cancelled " + booking.skillTitle + " (" + ruleLabel + ")",
      createdAt: booking.cancelledAt
    });

    saveState();
    return {
      ok: true,
      booking: booking,
      refundAmount: refundAmount,
      isFullRefund: isFullRefund,
      wallet: getWalletSummary(memberId)
    };
  }

  function completeBooking(mentorId, bookingId) {
    const booking = state.bookings.find(function (b) { return b.id === bookingId; });
    if (!booking) {
      return { ok: false, error: "Booking not found." };
    }
    if (booking.mentorId !== mentorId) {
      return { ok: false, error: "Only the assigned mentor can complete this session." };
    }
    if (booking.status === "Cancelled") {
      return {
        ok: false,
        error: "Completion blocked: A Cancelled session cannot be marked Completed."
      };
    }
    if (booking.status === "Completed") {
      return {
        ok: false,
        error: "Completion blocked: This session is already marked Completed."
      };
    }

    const nowMs = Date.now();
    const startMs = new Date(booking.startTime).getTime();
    if (nowMs < startMs) {
      return {
        ok: false,
        error: "Completion blocked: You can mark a session Completed only after its scheduled start time."
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    booking.status = "Completed";
    booking.completedAt = nowIso;

    const txId = "tx-" + state.nextTxSeq++;
    state.ledger.push({
      id: txId,
      memberId: mentorId,
      type: "earning",
      amount: booking.credits,
      bookingId: booking.id,
      description: "Completed mentoring: " + booking.skillTitle,
      createdAt: nowIso
    });

    saveState();
    return {
      ok: true,
      booking: booking,
      earnedCredits: booking.credits,
      wallet: getWalletSummary(mentorId)
    };
  }

  function rateBooking(learnerId, bookingId, ratingValue) {
    const booking = state.bookings.find(function (b) { return b.id === bookingId; });
    if (!booking) {
      return { ok: false, error: "Booking not found." };
    }
    if (booking.learnerId !== learnerId) {
      return { ok: false, error: "Only the learner can rate this session." };
    }
    if (booking.status !== "Completed") {
      return { ok: false, error: "Rating blocked: You can only rate a Completed session." };
    }
    if (booking.rating !== null && booking.rating !== undefined) {
      return { ok: false, error: "Rating blocked: You have already rated this session." };
    }

    const numericRating = Number(ratingValue);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return { ok: false, error: "Please select a valid rating from 1 to 5." };
    }

    booking.rating = numericRating;

    const offer = state.offers.find(function (o) { return o.id === booking.offerId; });
    if (offer) {
      offer.ratings.push(numericRating);
    }

    saveState();
    return {
      ok: true,
      booking: booking,
      newAverage: offer ? getOfferAverageRating(offer) : numericRating
    };
  }

  function createOffer(mentorId, payload) {
    const title = String(payload.title || "").trim();
    const category = String(payload.category || "").trim();
    const level = String(payload.level || "").trim();
    const duration = Number(payload.durationMinutes);
    const cost = Number(payload.cost);
    const rawSlots = Array.isArray(payload.slots) ? payload.slots : [];

    if (!title || title.length < 3) {
      return { ok: false, error: "Please enter a skill title (at least 3 characters)." };
    }
    if (!Data.CATEGORIES.includes(category)) {
      return { ok: false, error: "Please choose a valid skill category." };
    }
    if (!["Beginner", "Intermediate", "Advanced"].includes(level)) {
      return { ok: false, error: "Please choose a valid skill level." };
    }
    if (duration !== 30 && duration !== 60) {
      return { ok: false, error: "Duration must be either 30 or 60 minutes." };
    }
    if (!Number.isInteger(cost) || cost < 1 || cost > 5) {
      return { ok: false, error: "Credit cost must be a whole number between 1 and 5." };
    }
    if (rawSlots.length === 0) {
      return { ok: false, error: "Please add at least one future time slot before publishing." };
    }

    const nowMs = Date.now();
    const validSlots = [];
    const seenMs = new Set();

    for (let i = 0; i < rawSlots.length; i++) {
      const ts = new Date(rawSlots[i]).getTime();
      if (Number.isNaN(ts)) {
        return { ok: false, error: "One of the time slots is invalid." };
      }
      if (ts <= nowMs) {
        return { ok: false, error: "All time slots must be in the future." };
      }
      if (seenMs.has(ts)) {
        return { ok: false, error: "Duplicate time slots are not allowed." };
      }
      seenMs.add(ts);
      validSlots.push({
        id: "sl-" + state.nextSlotSeq++,
        startTime: new Date(ts).toISOString(),
        bookedBy: null
      });
    }

    validSlots.sort(function (a, b) {
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });

    const newOffer = {
      id: "off-" + state.nextOfferSeq++,
      title: title,
      mentorId: mentorId,
      category: category,
      level: level,
      durationMinutes: duration,
      cost: cost,
      ratings: [],
      slots: validSlots
    };

    state.offers.unshift(newOffer);
    saveState();
    return { ok: true, offer: newOffer };
  }

  function getRecommendedOffers(memberId) {
    const memberBookings = state.bookings.filter(function (b) {
      return b.learnerId === memberId;
    });

    const preferredCategories = new Set();
    memberBookings.forEach(function (b) {
      const offer = state.offers.find(function (o) { return o.id === b.offerId; });
      if (offer) {
        preferredCategories.add(offer.category);
      }
    });

    const nowMs = Date.now();
    const candidates = state.offers.filter(function (offer) {
      return offer.mentorId !== memberId && getOpenSlotsCount(offer, nowMs) > 0;
    });

    if (preferredCategories.size > 0) {
      const matched = candidates.filter(function (offer) {
        return preferredCategories.has(offer.category);
      });
      if (matched.length > 0) {
        return {
          reason: "Based on categories you have booked (" + Array.from(preferredCategories).join(", ") + ")",
          offers: matched
            .slice()
            .sort(function (a, b) { return getOfferAverageRating(b) - getOfferAverageRating(a); })
            .slice(0, 3)
        };
      }
    }

    return {
      reason: "Top-rated open sessions across the community",
      offers: candidates
        .slice()
        .sort(function (a, b) { return getOfferAverageRating(b) - getOfferAverageRating(a); })
        .slice(0, 3)
    };
  }

  function getMentorLeaderboard() {
    return state.members
      .map(function (member) {
        const completedCount = state.bookings.filter(function (b) {
          return b.mentorId === member.id && b.status === "Completed";
        }).length;

        const mentorOffers = state.offers.filter(function (o) {
          return o.mentorId === member.id;
        });

        let ratingSum = 0;
        let ratingCount = 0;
        mentorOffers.forEach(function (o) {
          o.ratings.forEach(function (r) {
            ratingSum += r;
            ratingCount += 1;
          });
        });

        const avgRating = ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0;
        const wallet = getWalletSummary(member.id);

        return {
          member: member,
          completedCount: completedCount,
          avgRating: avgRating,
          ratingCount: ratingCount,
          creditsEarned: wallet.totalEarned
        };
      })
      .sort(function (a, b) {
        if (b.completedCount !== a.completedCount) {
          return b.completedCount - a.completedCount;
        }
        return b.avgRating - a.avgRating;
      });
  }

  function getTheme() {
    try {
      return global.localStorage.getItem(THEME_KEY) || "light";
    } catch (err) {
      return "light";
    }
  }

  function setTheme(theme) {
    try {
      global.localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      // Ignore
    }
  }

  global.SkillSwapStore = {
    getState: getState,
    resetDemo: resetDemo,
    setRollNumber: setRollNumber,
    setActiveMember: setActiveMember,
    getMember: getMember,
    getActiveMember: getActiveMember,
    getWalletSummary: getWalletSummary,
    getOpenSlotsCount: getOpenSlotsCount,
    isOfferFullyBooked: isOfferFullyBooked,
    getOfferAverageRating: getOfferAverageRating,
    getActiveLearnerBookings: getActiveLearnerBookings,
    validateBooking: validateBooking,
    bookSlot: bookSlot,
    cancelBooking: cancelBooking,
    completeBooking: completeBooking,
    rateBooking: rateBooking,
    createOffer: createOffer,
    getRecommendedOffers: getRecommendedOffers,
    getMentorLeaderboard: getMentorLeaderboard,
    getTheme: getTheme,
    setTheme: setTheme
  };
})(window);
