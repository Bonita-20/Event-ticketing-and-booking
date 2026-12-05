export const MOCK_EVENTS = [
  {
    id: 'evt-lagos-tech',
    title: 'Lagos Tech & Sound Live',
    city: 'Lagos',
    venue: 'Landmark Centre, Victoria Island',
    date: '2026-12-15T18:00:00Z',
    published: true,
    tiers: [
      {
        id: 'tier-lt-gen',
        eventId: 'evt-lagos-tech',
        name: 'General Admission',
        priceCents: 250000, // ₦2,500
        capacity: 100,
        sold: 82,
      },
      {
        id: 'tier-lt-vip',
        eventId: 'evt-lagos-tech',
        name: 'VIP Front Row',
        priceCents: 1000000, // ₦10,000
        capacity: 20,
        sold: 20, // Sold out!
      },
    ],
  },
  {
    id: 'evt-abuja-jazz',
    title: 'Abuja Jazz Under the Stars',
    city: 'Abuja',
    venue: 'Transcorp Hilton Gardens',
    date: '2026-12-10T19:30:00Z',
    published: true,
    tiers: [
      {
        id: 'tier-aj-std',
        eventId: 'evt-abuja-jazz',
        name: 'Garden Lawn',
        priceCents: 150000, // ₦1,500
        capacity: 80,
        sold: 35,
      },
      {
        id: 'tier-aj-table',
        eventId: 'evt-abuja-jazz',
        name: 'Reserved Table Seat',
        priceCents: 500000, // ₦5,000
        capacity: 15,
        sold: 12,
      },
    ],
  },
  {
    id: 'evt-ilorin-culture',
    title: 'Kwara Cultural & Spoken Word Fest',
    city: 'Ilorin',
    venue: 'Metropolitan Square',
    date: '2026-12-18T16:00:00Z',
    published: true,
    tiers: [
      {
        id: 'tier-ic-reg',
        eventId: 'evt-ilorin-culture',
        name: 'Regular Entry',
        priceCents: 100000, // ₦1,000
        capacity: 150,
        sold: 40,
      },
    ],
  },
  {
    id: 'evt-lagos-afro',
    title: 'Eko Afrobeats Night',
    city: 'Lagos',
    venue: 'Eko Convention Centre',
    date: '2026-12-22T21:00:00Z',
    published: true,
    tiers: [
      {
        id: 'tier-ea-early',
        eventId: 'evt-lagos-afro',
        name: 'Early Bird',
        priceCents: 300000, // ₦3,000
        capacity: 50,
        sold: 50, // Sold out!
      },
      {
        id: 'tier-ea-phase2',
        eventId: 'evt-lagos-afro',
        name: 'Phase 2 Regular',
        priceCents: 450000, // ₦4,500
        capacity: 120,
        sold: 95,
      },
    ],
  },
];