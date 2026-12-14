(function (global) {
  "use strict";

  const STARTING_CREDITS = 10;
  const MAX_ACTIVE_BOOKINGS = 3;
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  const DEFAULT_ROLL_NUMBER = "2026CS101";

  const CATEGORIES = [
    "Programming",
    "Design",
    "Music",
    "Languages",
    "Academics",
    "Productivity"
  ];

  function offsetIso(hoursFromNow, minutesFromNow) {
    const ms =
      Date.now() +
      (hoursFromNow || 0) * 60 * 60 * 1000 +
      (minutesFromNow || 0) * 60 * 1000;
    return new Date(ms).toISOString();
  }

  function createInitialState() {
    const members = [
      { id: "m1", name: "Aarav Mehta", department: "Computer Science • Year 3" },
      { id: "m2", name: "Priya Nair", department: "Visual Design • Year 2" },
      { id: "m3", name: "Rohan Kapoor", department: "Music & Audio • Year 4" },
      { id: "m4", name: "Ananya Iyer", department: "Data & Languages • Year 3" },
      { id: "m5", name: "Kabir Verma", department: "Mathematics & Finance • Year 2" }
    ];

    const offers = [
      {
        id: "off-1",
        title: "React & TypeScript Crash Course",
        mentorId: "m1",
        category: "Programming",
        level: "Intermediate",
        durationMinutes: 60,
        cost: 3,
        ratings: [5, 4, 5],
        slots: [
          { id: "sl-1", startTime: offsetIso(1, 30), bookedBy: "BK-1003" }, // +90m (<2h rule test!)
          { id: "sl-2", startTime: offsetIso(26, 0), bookedBy: null },
          { id: "sl-3", startTime: offsetIso(52, 0), bookedBy: null },
          { id: "sl-4", startTime: offsetIso(97, 0), bookedBy: null }
        ]
      },
      {
        id: "off-2",
        title: "Python Data Structures & Algorithms",
        mentorId: "m1",
        category: "Programming",
        level: "Advanced",
        durationMinutes: 60,
        cost: 4,
        ratings: [5, 5],
        slots: [
          { id: "sl-5", startTime: offsetIso(-3, 0), bookedBy: null }, // Past unbooked slot
          { id: "sl-6", startTime: offsetIso(5, 0), bookedBy: null },  // Overlaps +5h
          { id: "sl-7", startTime: offsetIso(29, 0), bookedBy: null },
          { id: "sl-8", startTime: offsetIso(74, 0), bookedBy: null }
        ]
      },
      {
        id: "off-3",
        title: "Acoustic Guitar Fingerpicking",
        mentorId: "m3",
        category: "Music",
        level: "Beginner",
        durationMinutes: 30,
        cost: 2,
        ratings: [4, 5],
        slots: [
          { id: "sl-9", startTime: offsetIso(-26, 0), bookedBy: "BK-1001" }, // Completed
          { id: "sl-10", startTime: offsetIso(3, 0), bookedBy: null },
          { id: "sl-11", startTime: offsetIso(27, 0), bookedBy: null },
          { id: "sl-12", startTime: offsetIso(54, 0), bookedBy: null }
        ]
      },
      {
        id: "off-4",
        title: "Music Production in Ableton Live",
        mentorId: "m3",
        category: "Music",
        level: "Intermediate",
        durationMinutes: 60,
        cost: 3,
        ratings: [4, 4, 5],
        slots: [
          { id: "sl-13", startTime: offsetIso(0, -40), bookedBy: "BK-1002" }, // Started 40m ago (ready to complete!)
          { id: "sl-14", startTime: offsetIso(6, 0), bookedBy: null },
          { id: "sl-15", startTime: offsetIso(49, 0), bookedBy: null },
          { id: "sl-16", startTime: offsetIso(123, 0), bookedBy: null }
        ]
      },
      {
        id: "off-5",
        title: "Figma UI Systems & Auto-Layout",
        mentorId: "m2",
        category: "Design",
        level: "Intermediate",
        durationMinutes: 60,
        cost: 3,
        ratings: [5, 5, 4],
        slots: [
          { id: "sl-17", startTime: offsetIso(4, 0), bookedBy: null },
          { id: "sl-18", startTime: offsetIso(25, 0), bookedBy: null },
          { id: "sl-19", startTime: offsetIso(77, 0), bookedBy: null }
        ]
      },
      {
        id: "off-6",
        title: "Brand Identity & Typography Basics",
        mentorId: "m2",
        category: "Design",
        level: "Beginner",
        durationMinutes: 30,
        cost: 1,
        ratings: [4, 5],
        slots: [
          // All slots taken -> Fully Booked!
          { id: "sl-20", startTime: offsetIso(-20, 0), bookedBy: "BK-1005" },
          { id: "sl-21", startTime: offsetIso(52, 0), bookedBy: "BK-1006" }
        ]
      },
      {
        id: "off-7",
        title: "Conversational Spanish for Beginners",
        mentorId: "m4",
        category: "Languages",
        level: "Beginner",
        durationMinutes: 30,
        cost: 1,
        ratings: [4, 5, 4],
        slots: [
          { id: "sl-22", startTime: offsetIso(4, 0), bookedBy: null },
          { id: "sl-23", startTime: offsetIso(28, 0), bookedBy: null },
          { id: "sl-24", startTime: offsetIso(98, 0), bookedBy: null }
        ]
      },
      {
        id: "off-8",
        title: "SQL & Relational Schema Design",
        mentorId: "m1",
        category: "Programming",
        level: "Beginner",
        durationMinutes: 60,
        cost: 3,
        ratings: [5, 4],
        slots: [
          { id: "sl-25", startTime: offsetIso(5, 0), bookedBy: null }, // Overlaps +5h
          { id: "sl-26", startTime: offsetIso(50, 0), bookedBy: null },
          { id: "sl-27", startTime: offsetIso(145, 0), bookedBy: null }
        ]
      },
      {
        id: "off-9",
        title: "Calculus & Linear Algebra Review",
        mentorId: "m5",
        category: "Academics",
        level: "Intermediate",
        durationMinutes: 60,
        cost: 4,
        ratings: [5, 5, 5],
        slots: [
          { id: "sl-28", startTime: offsetIso(3, 0), bookedBy: null },
          { id: "sl-29", startTime: offsetIso(30, 0), bookedBy: null },
          { id: "sl-30", startTime: offsetIso(76, 0), bookedBy: null }
        ]
      },
      {
        id: "off-10",
        title: "JLPT N5 Japanese Essentials",
        mentorId: "m4",
        category: "Languages",
        level: "Beginner",
        durationMinutes: 30,
        cost: 2,
        ratings: [4, 4],
        slots: [
          { id: "sl-31", startTime: offsetIso(7, 0), bookedBy: null },
          { id: "sl-32", startTime: offsetIso(51, 0), bookedBy: null },
          { id: "sl-33", startTime: offsetIso(125, 0), bookedBy: null }
        ]
      },
      {
        id: "off-11",
        title: "Excel & Financial Modeling",
        mentorId: "m5",
        category: "Productivity",
        level: "Intermediate",
        durationMinutes: 60,
        cost: 3,
        ratings: [4, 5, 4],
        slots: [
          { id: "sl-34", startTime: offsetIso(5, 0), bookedBy: "BK-1004" }, // Taken by Priya!
          { id: "sl-35", startTime: offsetIso(32, 0), bookedBy: null },
          { id: "sl-36", startTime: offsetIso(100, 0), bookedBy: null }
        ]
      },
      {
        id: "off-12",
        title: "System Design & Scalability Prep",
        mentorId: "m5",
        category: "Programming",
        level: "Advanced",
        durationMinutes: 60,
        cost: 5,
        ratings: [5, 5, 4],
        slots: [
          { id: "sl-37", startTime: offsetIso(5, 0), bookedBy: null }, // Overlaps +5h
          { id: "sl-38", startTime: offsetIso(53, 0), bookedBy: null },
          { id: "sl-39", startTime: offsetIso(147, 0), bookedBy: null }
        ]
      },
      {
        id: "off-13",
        title: "Motion Graphics in After Effects",
        mentorId: "m2",
        category: "Design",
        level: "Advanced",
        durationMinutes: 60,
        cost: 4,
        ratings: [4, 5],
        slots: [
          { id: "sl-40", startTime: offsetIso(8, 0), bookedBy: null },
          { id: "sl-41", startTime: offsetIso(31, 0), bookedBy: null },
          { id: "sl-42", startTime: offsetIso(100, 0), bookedBy: null }
        ]
      },
      {
        id: "off-14",
        title: "Notion Second Brain & Study Workflows",
        mentorId: "m4",
        category: "Productivity",
        level: "Beginner",
        durationMinutes: 30,
        cost: 1,
        ratings: [3, 4, 5],
        slots: [
          { id: "sl-43", startTime: offsetIso(5, 0), bookedBy: null }, // Overlaps +5h
          { id: "sl-44", startTime: offsetIso(73, 0), bookedBy: null },
          { id: "sl-45", startTime: offsetIso(122, 0), bookedBy: null }
        ]
      },
      {
        id: "off-15",
        title: "Vocal Warmups & Ear Training",
        mentorId: "m3",
        category: "Music",
        level: "Beginner",
        durationMinutes: 30,
        cost: 2,
        ratings: [5],
        slots: [
          { id: "sl-46", startTime: offsetIso(1, 30), bookedBy: null }, // Open <2h slot for quick refund test!
          { id: "sl-47", startTime: offsetIso(55, 0), bookedBy: null }
        ]
      }
    ];

    const bookings = [
      {
        id: "BK-1001",
        offerId: "off-3",
        slotId: "sl-9",
        skillTitle: "Acoustic Guitar Fingerpicking",
        mentorId: "m3",
        learnerId: "m2",
        startTime: offers[2].slots[0].startTime,
        durationMinutes: 30,
        credits: 2,
        status: "Completed",
        rating: null,
        createdAt: offsetIso(-30, 0),
        completedAt: offsetIso(-25, 0)
      },
      {
        id: "BK-1002",
        offerId: "off-4",
        slotId: "sl-13",
        skillTitle: "Music Production in Ableton Live",
        mentorId: "m3",
        learnerId: "m4",
        startTime: offers[3].slots[0].startTime, // Started 40m ago
        durationMinutes: 60,
        credits: 3,
        status: "Booked",
        rating: null,
        createdAt: offsetIso(-6, 0)
      },
      {
        id: "BK-1003",
        offerId: "off-1",
        slotId: "sl-1",
        skillTitle: "React & TypeScript Crash Course",
        mentorId: "m1",
        learnerId: "m4",
        startTime: offers[0].slots[0].startTime, // Starts in +90m
        durationMinutes: 60,
        credits: 3,
        status: "Booked",
        rating: null,
        createdAt: offsetIso(-4, 0)
      },
      {
        id: "BK-1004",
        offerId: "off-11",
        slotId: "sl-34",
        skillTitle: "Excel & Financial Modeling",
        mentorId: "m5",
        learnerId: "m2",
        startTime: offers[10].slots[0].startTime, // Starts in +5h
        durationMinutes: 60,
        credits: 3,
        status: "Booked",
        rating: null,
        createdAt: offsetIso(-2, 0)
      },
      {
        id: "BK-1005",
        offerId: "off-6",
        slotId: "sl-20",
        skillTitle: "Brand Identity & Typography Basics",
        mentorId: "m2",
        learnerId: "m5",
        startTime: offers[5].slots[0].startTime, // Completed
        durationMinutes: 30,
        credits: 1,
        status: "Completed",
        rating: 5,
        createdAt: offsetIso(-28, 0),
        completedAt: offsetIso(-19, 0)
      },
      {
        id: "BK-1006",
        offerId: "off-6",
        slotId: "sl-21",
        skillTitle: "Brand Identity & Typography Basics",
        mentorId: "m2",
        learnerId: "m3",
        startTime: offers[5].slots[1].startTime, // Future
        durationMinutes: 30,
        credits: 1,
        status: "Booked",
        rating: null,
        createdAt: offsetIso(-1, 0)
      }
    ];

    const ledger = [
      {
        id: "tx-1",
        memberId: "m2",
        type: "booking",
        amount: -2,
        bookingId: "BK-1001",
        description: "Booked Acoustic Guitar Fingerpicking",
        createdAt: offsetIso(-30, 0)
      },
      {
        id: "tx-2",
        memberId: "m3",
        type: "earning",
        amount: 2,
        bookingId: "BK-1001",
        description: "Completed mentoring: Acoustic Guitar Fingerpicking",
        createdAt: offsetIso(-25, 0)
      },
      {
        id: "tx-3",
        memberId: "m4",
        type: "booking",
        amount: -3,
        bookingId: "BK-1002",
        description: "Booked Music Production in Ableton Live",
        createdAt: offsetIso(-6, 0)
      },
      {
        id: "tx-4",
        memberId: "m4",
        type: "booking",
        amount: -3,
        bookingId: "BK-1003",
        description: "Booked React & TypeScript Crash Course",
        createdAt: offsetIso(-4, 0)
      },
      {
        id: "tx-5",
        memberId: "m2",
        type: "booking",
        amount: -3,
        bookingId: "BK-1004",
        description: "Booked Excel & Financial Modeling",
        createdAt: offsetIso(-2, 0)
      },
      {
        id: "tx-6",
        memberId: "m5",
        type: "booking",
        amount: -1,
        bookingId: "BK-1005",
        description: "Booked Brand Identity & Typography Basics",
        createdAt: offsetIso(-28, 0)
      },
      {
        id: "tx-7",
        memberId: "m2",
        type: "earning",
        amount: 1,
        bookingId: "BK-1005",
        description: "Completed mentoring: Brand Identity & Typography Basics",
        createdAt: offsetIso(-19, 0)
      },
      {
        id: "tx-8",
        memberId: "m3",
        type: "booking",
        amount: -1,
        bookingId: "BK-1006",
        description: "Booked Brand Identity & Typography Basics",
        createdAt: offsetIso(-1, 0)
      }
    ];

    return {
      version: 1,
      activeMemberId: "m1",
      rollNumber: DEFAULT_ROLL_NUMBER,
      members: members,
      offers: offers,
      bookings: bookings,
      ledger: ledger,
      nextBookingSeq: 1007,
      nextOfferSeq: 16,
      nextSlotSeq: 48,
      nextTxSeq: 9
    };
  }

  global.SkillSwapData = {
    STARTING_CREDITS: STARTING_CREDITS,
    MAX_ACTIVE_BOOKINGS: MAX_ACTIVE_BOOKINGS,
    TWO_HOURS_MS: TWO_HOURS_MS,
    DEFAULT_ROLL_NUMBER: DEFAULT_ROLL_NUMBER,
    CATEGORIES: CATEGORIES,
    createInitialState: createInitialState
  };
})(window);
