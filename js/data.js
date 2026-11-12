/* FuturePenang prototype: all sample data lives in this file.
   Nothing here is real. Changes made in the demo are kept in memory until the page is reloaded. */

const DEMO_TODAY = '2026-11-06';
const HOTLINE = '1-800-00-0000';
const OFFICE_HOURS = 'Monday to Friday, 8:30 am to 5:30 pm';
const OFFICE_ADDRESS = 'Level 12, Menara FuturePenang, Jalan Penang, 10000 George Town';

const AREAS = [
  { id: 'georgetown', name: 'George Town' },
  { id: 'jelutong', name: 'Jelutong' },
  { id: 'gelugor', name: 'Gelugor' },
  { id: 'sgnibong', name: 'Sungai Nibong' },
  { id: 'bayanlepas', name: 'Bayan Lepas' },
  { id: 'silicon', name: 'Silicon Island' }
];

const STATIONS = [
  { id: 'komtar', name: 'Komtar', area: 'georgetown', lat: 5.4146, lng: 100.3297 },
  { id: 'jelutong', name: 'Jelutong', area: 'jelutong', lat: 5.3935, lng: 100.3228 },
  { id: 'gelugor', name: 'Gelugor', area: 'gelugor', lat: 5.3655, lng: 100.3138 },
  { id: 'sgnibong', name: 'Sungai Nibong', area: 'sgnibong', lat: 5.3448, lng: 100.3078 },
  { id: 'bayanlepas', name: 'Bayan Lepas', area: 'bayanlepas', lat: 5.3198, lng: 100.3010 },
  { id: 'airport', name: 'Penang Airport', area: 'bayanlepas', lat: 5.2978, lng: 100.2798 },
  { id: 'silicon', name: 'Silicon Island', area: 'silicon', lat: 5.2800, lng: 100.3160 }
];

/* Sample alignment for drawing only (not to scale). */
const LINE_MAIN = ['komtar', 'jelutong', 'gelugor', 'sgnibong', 'bayanlepas', 'silicon'];
const LINE_BRANCH = ['bayanlepas', 'airport'];

const NOTICE_TYPES = {
  closure: { label: 'Road closure', plural: 'Road closures', tone: 'red', icon: 'closure' },
  detour: { label: 'Detour', plural: 'Detours', tone: 'amber', icon: 'detour' },
  walkway: { label: 'Walkway change', plural: 'Walkway changes', tone: 'blue', icon: 'walk' },
  schedule: { label: 'Work schedule', plural: 'Work schedules', tone: 'grey', icon: 'calendar' }
};

const ROLES = {
  guest: 'Guest',
  community: 'Community User',
  business: 'Business Owner',
  businessPending: 'Business Owner (not yet approved)',
  officer: 'Project Officer',
  admin: 'Authority Admin'
};

const USERS = {
  community: { id: 'u-com', name: 'Tan Mei Ling', email: 'meiling.tan@example.com', phone: '012-345 6789', joined: '2026-09-14' },
  business: { id: 'u-biz', name: 'Ahmad Faizal bin Rahman', email: 'faizal.rahman@example.com', phone: '016-412 3307', joined: '2026-08-30' },
  businessPending: { id: 'u-bizp', name: 'Lim Kok Wai', email: 'kokwai.lim@example.com', phone: '019-551 2080', joined: '2026-11-03', premisesName: 'Lim Brothers Motor Workshop' },
  officer: { id: 'u-off', name: 'Nurul Huda binti Ismail', email: 'nurul.huda@futurepenang.example', phone: '04-000 1412', joined: '2026-06-02', officerId: 'PO-0412' },
  admin: { id: 'u-adm', name: 'Rajesh Kumar a/l Subramaniam', email: 'rajesh.kumar@futurepenang.example', phone: '04-000 1001', joined: '2026-05-11' }
};

/* Areas the community user gets alerts for (My Areas). */
const MY_AREAS = { community: ['jelutong', 'gelugor'], business: ['jelutong', 'gelugor'] };

const ANNOUNCEMENTS = [
  {
    id: 'an-0141', no: 'FP/AN/2026/0141', status: 'published', type: 'closure',
    title: 'Jalan Magazine closed at night near Komtar',
    location: 'Jalan Magazine, between Jalan Penang and Jalan Dr Lim Chwee Leong',
    area: 'georgetown', station: 'komtar', lat: 5.4128, lng: 100.3318,
    start: '2026-11-02', end: '2026-11-30', hours: '10:00 pm to 6:00 am, every night',
    summary: 'Full road closure at night for the lifting of station beams over Jalan Magazine.',
    details: 'Cranes will lift the precast beams for Komtar station into place. For safety, both directions of Jalan Magazine between Jalan Penang and Jalan Dr Lim Chwee Leong will be closed to all vehicles at night. The road opens as normal during the day. Pedestrians can still use the covered walkway on the Komtar side.',
    altRoute: 'Drivers heading to Komtar should use Jalan Penang and Jalan Dr Lim Chwee Leong. Buses will stop at the temporary stop on Jalan Penang.',
    attachments: [{ name: 'Traffic management plan - Jalan Magazine.pdf', size: '1.2 MB' }, { name: 'Diversion map.pdf', size: '640 KB' }],
    updated: '2026-11-06T09:15'
  },
  {
    id: 'an-0138', no: 'FP/AN/2026/0138', status: 'published', type: 'detour',
    title: 'Lebuhraya Tun Dr Lim Chong Eu northbound lane diverted at Jelutong',
    location: 'Lebuhraya Tun Dr Lim Chong Eu, northbound, near the Jelutong exit',
    area: 'jelutong', station: 'jelutong', lat: 5.3972, lng: 100.3262,
    start: '2026-10-20', end: '2026-12-15', hours: '24 hours',
    summary: 'The two northbound lanes are moved to a temporary road next to the works area.',
    details: 'To build the Jelutong station pier, the northbound lanes are shifted about 20 metres towards the sea onto a temporary road. Two lanes stay open. The speed limit through the diversion is 50 km/h.',
    altRoute: 'Follow the yellow diversion signs. Drivers going to Jalan Jelutong should leave at the earlier Jelutong exit.',
    attachments: [{ name: 'Lane diversion layout.pdf', size: '880 KB' }],
    updated: '2026-11-04T16:40'
  },
  {
    id: 'an-0139', no: 'FP/AN/2026/0139', status: 'published', type: 'walkway',
    title: 'Jalan Jelutong walkway moved to the opposite side',
    location: 'Jalan Jelutong, in front of the Jelutong market',
    area: 'jelutong', station: 'jelutong', lat: 5.3905, lng: 100.3150,
    start: '2026-10-26', end: '2026-11-22', hours: '24 hours',
    summary: 'The walkway on the market side is closed. Use the covered walkway on the other side.',
    details: 'Utility pipes are being moved under the market-side walkway. A covered temporary walkway with handrails is open on the opposite side of Jalan Jelutong. A marshal will help people cross at the zebra crossing from 7:00 am to 7:00 pm.',
    altRoute: 'Cross at the zebra crossing beside the market and use the covered walkway on the other side.',
    attachments: [],
    updated: '2026-10-25T11:00'
  },
  {
    id: 'an-0142', no: 'FP/AN/2026/0142', status: 'published', type: 'schedule',
    title: 'Piling works at Gelugor station site',
    location: 'Jalan Sultan Azlan Shah, near the Gelugor flyover',
    area: 'gelugor', station: 'gelugor', lat: 5.3618, lng: 100.3072,
    start: '2026-11-01', end: '2027-01-31', hours: 'Monday to Saturday, 8:00 am to 7:00 pm',
    summary: 'Piling for the station foundations. Expect noise and lorries during working hours.',
    details: 'Bored piling will take place inside the hoarded site. No piling on Sundays or public holidays. Noise and dust levels are checked every day. Lorries will enter and leave the site from Jalan Sultan Azlan Shah with a flagman on duty.',
    altRoute: 'No change to traffic. Expect slow lorries at the site entrance.',
    attachments: [{ name: 'Works schedule - Gelugor.pdf', size: '410 KB' }],
    updated: '2026-10-30T10:20'
  },
  {
    id: 'an-0143', no: 'FP/AN/2026/0143', status: 'published', type: 'closure',
    title: 'Sungai Nibong slip road from Jalan Sultan Azlan Shah closed',
    location: 'Slip road from Jalan Sultan Azlan Shah to the Sungai Nibong bus terminal',
    area: 'sgnibong', station: 'sgnibong', lat: 5.3440, lng: 100.3030,
    start: '2026-11-09', end: '2026-11-16', hours: '11:00 pm to 5:00 am, every night',
    summary: 'The slip road will be closed at night to resurface the road near the station.',
    details: 'The slip road will be resurfaced after the drainage works. The bus terminal stays open. Buses will use the main entrance on Jalan Sultan Azlan Shah.',
    altRoute: 'Continue on Jalan Sultan Azlan Shah and turn in at the next junction to reach the terminal.',
    attachments: [{ name: 'Night closure notice - Sungai Nibong.pdf', size: '300 KB' }],
    updated: '2026-11-05T14:05'
  },
  {
    id: 'an-0140', no: 'FP/AN/2026/0140', status: 'published', type: 'detour',
    title: 'Jalan Mahsuri traffic diverted at night',
    location: 'Jalan Mahsuri, Bayan Baru, near the Bayan Lepas station site',
    area: 'bayanlepas', station: 'bayanlepas', lat: 5.3285, lng: 100.2905,
    start: '2026-11-04', end: '2026-11-28', hours: '9:00 pm to 6:00 am, every night',
    summary: 'One direction of Jalan Mahsuri is closed at night. Traffic uses a signed diversion.',
    details: 'Underground cables are being moved across Jalan Mahsuri. Eastbound traffic is diverted through the nearby side roads at night. Westbound traffic is not affected.',
    altRoute: 'Eastbound: follow the diversion signs through Jalan Tengah and rejoin Jalan Mahsuri after the works.',
    attachments: [{ name: 'Diversion map - Jalan Mahsuri.pdf', size: '520 KB' }],
    updated: '2026-11-03T17:30'
  },
  {
    id: 'an-0144', no: 'FP/AN/2026/0144', status: 'published', type: 'closure',
    title: 'Jalan Lapangan Terbang lane closure near Penang Airport',
    location: 'Jalan Lapangan Terbang, approach to Penang International Airport',
    area: 'bayanlepas', station: 'airport', lat: 5.2995, lng: 100.2830,
    start: '2026-11-12', end: '2026-11-19', hours: '24 hours',
    summary: 'One lane will be closed in each direction while the viaduct crosses the road.',
    details: 'One lane in each direction will be closed for the viaduct crossing near the airport. Travellers should allow an extra 15 minutes to reach the airport.',
    altRoute: 'Allow extra time. Airport buses keep their usual stops.',
    attachments: [],
    updated: '2026-11-05T09:00'
  },
  {
    id: 'an-0137', no: 'FP/AN/2026/0137', status: 'published', type: 'schedule',
    title: 'Marine works for the Silicon Island link',
    location: 'Coastal works area off Batu Maung, towards Silicon Island',
    area: 'silicon', station: 'silicon', lat: 5.2860, lng: 100.3110,
    start: '2026-10-15', end: '2026-12-31', hours: 'Every day, 7:00 am to 7:00 pm',
    summary: 'Barges and cranes working offshore. Fishing boats must keep out of the marked area.',
    details: 'Marine piling for the link to Silicon Island. A marked safety zone is in place around the barges. Local fishing jetties are not affected.',
    altRoute: 'Boats should keep outside the yellow buoys around the works area.',
    attachments: [{ name: 'Marine safety zone.pdf', size: '760 KB' }],
    updated: '2026-10-14T15:45'
  },
  {
    id: 'an-0129', no: 'FP/AN/2026/0129', status: 'published', type: 'closure',
    title: 'Jalan Dr Lim Chwee Leong junction closed for weekend works',
    location: 'Junction of Jalan Dr Lim Chwee Leong and Jalan Magazine',
    area: 'georgetown', station: 'komtar', lat: 5.4140, lng: 100.3345,
    start: '2026-10-03', end: '2026-10-25', hours: 'Saturday and Sunday, 10:00 pm to 6:00 am',
    summary: 'Weekend night closure for utility diversion works.',
    details: 'Utility pipes were moved at the junction. Works are complete.',
    altRoute: 'Jalan Penang was used as the diversion route.',
    attachments: [],
    updated: '2026-10-02T12:00'
  },
  {
    id: 'an-0131', no: 'FP/AN/2026/0131', status: 'published', type: 'walkway',
    title: 'Jalan Tun Dr Awang walkway closed near Sungai Nibong',
    location: 'Jalan Tun Dr Awang, near the Sungai Nibong roundabout',
    area: 'sgnibong', station: 'sgnibong', lat: 5.3470, lng: 100.2990,
    start: '2026-10-01', end: '2026-10-31', hours: '24 hours',
    summary: 'The walkway was closed for drain works. A temporary path was provided.',
    details: 'Drain works next to the walkway are complete and the walkway has reopened.',
    altRoute: 'A temporary path was provided on the road side behind barriers.',
    attachments: [],
    updated: '2026-09-30T10:00'
  },
  {
    id: 'an-0145', no: 'FP/AN/2026/0145', status: 'draft', type: 'detour',
    title: 'Jalan Jelutong bus stop moved during drainage works',
    location: 'Jalan Jelutong, bus stop near Jalan Perak junction',
    area: 'jelutong', station: 'jelutong', lat: 5.3955, lng: 100.3175,
    start: '2026-11-18', end: '2026-12-10', hours: '24 hours',
    summary: 'The bus stop will move 80 metres north while the drain is rebuilt.',
    details: 'Draft. Waiting for confirmation from the bus operator.',
    altRoute: 'Use the temporary bus stop 80 metres north.',
    attachments: [],
    updated: '2026-11-05T18:10'
  }
];

const BUSINESSES = [
  {
    id: 'b01', photo: 'images/premises/b01.jpg', owner: 'u-biz', name: 'Kedai Kopi Jelutong', category: 'Coffee shop', area: 'jelutong', station: 'jelutong',
    address: '112 Jalan Jelutong, 11600 Jelutong, Pulau Pinang', lat: 5.3912, lng: 100.3162, status: 'limited',
    hours: 'Every day, 6:30 am to 3:00 pm', phone: '04-000 2112',
    note: 'Open as usual. The front walkway is closed, so please use the side entrance.',
    howToGet: 'Use the covered temporary walkway on the opposite side of Jalan Jelutong, cross at the zebra crossing beside the market and enter from the side lane.',
    parking: 'Street parking on Jalan Perak, about 2 minutes on foot.'
  },
  {
    id: 'b02', photo: 'images/premises/b02.jpg', owner: 'u-biz', name: 'Faizal Hardware & Trading', category: 'Hardware shop', area: 'gelugor', station: 'gelugor',
    address: '27 Jalan Sultan Azlan Shah, 11700 Gelugor, Pulau Pinang', lat: 5.3628, lng: 100.3095, status: 'open',
    hours: 'Monday to Saturday, 9:00 am to 6:30 pm', phone: '04-000 2027',
    note: 'Open as usual. Deliveries may be slower during piling hours.',
    howToGet: 'Enter from Jalan Sultan Azlan Shah. The shop is two doors after the works site entrance.',
    parking: 'Own parking in front of the shop (4 bays).'
  },
  {
    id: 'b03', photo: 'images/premises/b03.jpg', owner: 'u-other1', name: 'Restoran Nasi Kandar Magazine', category: 'Restaurant', area: 'georgetown', station: 'komtar',
    address: '45 Jalan Magazine, 10300 George Town, Pulau Pinang', lat: 5.4120, lng: 100.3305, status: 'limited',
    hours: 'Every day, 7:00 am to 11:00 pm', phone: '04-000 2045',
    note: 'Jalan Magazine is closed at night. Walk in from Jalan Penang after 10:00 pm.',
    howToGet: 'From Komtar, use the covered walkway along Jalan Magazine. At night, walk in from Jalan Penang.',
    parking: 'Komtar car park, about 5 minutes on foot.'
  },
  {
    id: 'b04', photo: 'images/premises/b04.jpg', owner: 'u-other2', name: 'Komtar Optometry Centre', category: 'Optician', area: 'georgetown', station: 'komtar',
    address: 'Lot 2-18, Komtar, Jalan Penang, 10000 George Town, Pulau Pinang', lat: 5.4152, lng: 100.3290, status: 'open',
    hours: 'Monday to Saturday, 10:00 am to 8:00 pm', phone: '04-000 2218',
    note: 'Open as usual.', howToGet: 'Inside Komtar, level 2. Enter from Jalan Penang.', parking: 'Komtar car park.'
  },
  {
    id: 'b05', photo: 'images/premises/b05.jpg', owner: 'u-other3', name: 'Gelugor Fresh Mart', category: 'Grocery', area: 'gelugor', station: 'gelugor',
    address: '8 Lorong Sultan Azlan Shah, 11700 Gelugor, Pulau Pinang', lat: 5.3605, lng: 100.3060, status: 'closed',
    hours: 'Closed until 20 November 2026', phone: '04-000 2008',
    note: 'Temporarily closed while the shop front is rebuilt after drain works. Reopening 20 November 2026.',
    howToGet: 'Not open to the public at the moment.', parking: 'Not available during the closure.'
  },
  {
    id: 'b06', photo: 'images/premises/b06.jpg', owner: 'u-other4', name: 'Klinik Keluarga Sungai Nibong', category: 'Clinic', area: 'sgnibong', station: 'sgnibong',
    address: '3 Jalan Sungai Nibong, 11900 Bayan Lepas, Pulau Pinang', lat: 5.3460, lng: 100.3055, status: 'open',
    hours: 'Every day, 8:00 am to 10:00 pm', phone: '04-000 2003',
    note: 'Open as usual. Wheelchair access from the front.', howToGet: 'Next to the Sungai Nibong bus terminal.', parking: 'Clinic parking at the back (6 bays).'
  },
  {
    id: 'b07', photo: 'images/premises/b07.jpg', owner: 'u-other5', name: 'Bayan Baru Laundry Services', category: 'Laundry', area: 'bayanlepas', station: 'bayanlepas',
    address: '61 Jalan Mahsuri, 11950 Bayan Lepas, Pulau Pinang', lat: 5.3292, lng: 100.2880, status: 'limited',
    hours: 'Every day, 8:00 am to 9:00 pm', phone: '04-000 2061',
    note: 'Eastbound Jalan Mahsuri is closed at night. Collection is still available until 9:00 pm.',
    howToGet: 'Come from the westbound side of Jalan Mahsuri after 9:00 pm.', parking: 'Shared parking in front of the shop row.'
  },
  {
    id: 'b08', photo: 'images/premises/b08.jpg', owner: 'u-other6', name: 'Mahsuri Printing Services', category: 'Printing', area: 'bayanlepas', station: 'bayanlepas',
    address: '74 Jalan Mahsuri, 11950 Bayan Lepas, Pulau Pinang', lat: 5.3278, lng: 100.2925, status: 'open',
    hours: 'Monday to Friday, 9:00 am to 6:00 pm', phone: '04-000 2074',
    note: 'Open as usual.', howToGet: 'On Jalan Mahsuri, opposite the bank.', parking: 'Shared parking in front of the shop row.'
  },
  {
    id: 'b09', photo: 'images/premises/b09.jpg', owner: 'u-other7', name: 'Lepas Auto Service', category: 'Car workshop', area: 'bayanlepas', station: 'airport',
    address: '19 Jalan Lapangan Terbang, 11900 Bayan Lepas, Pulau Pinang', lat: 5.3005, lng: 100.2812, status: 'closed',
    hours: 'Closed 12 to 19 November 2026', phone: '04-000 2019',
    note: 'Temporarily closed during the lane closure. Bookings move to the following week.',
    howToGet: 'Not open to the public during the lane closure.', parking: 'Not available during the closure.'
  },
  {
    id: 'b10', photo: 'images/premises/b10.jpg', owner: 'u-other8', name: 'Roti Jelutong Bakery', category: 'Bakery', area: 'jelutong', station: 'jelutong',
    address: '201 Jalan Jelutong, 11600 Jelutong, Pulau Pinang', lat: 5.3880, lng: 100.3140, status: 'open',
    hours: 'Every day, 6:00 am to 6:00 pm', phone: '04-000 2201',
    note: 'Open as usual.', howToGet: 'On Jalan Jelutong, south of the market.', parking: 'Street parking.'
  },
  {
    id: 'b11', photo: 'images/premises/b11.jpg', owner: 'u-other9', name: 'Batu Maung Seafood Corner', category: 'Restaurant', area: 'silicon', station: 'silicon',
    address: '5 Jalan Batu Maung, 11960 Batu Maung, Pulau Pinang', lat: 5.2850, lng: 100.2950, status: 'open',
    hours: 'Tuesday to Sunday, 11:00 am to 10:00 pm', phone: '04-000 2005',
    note: 'Open as usual.', howToGet: 'Along the Batu Maung coastal road, next to the jetty.', parking: 'Own parking (10 bays).'
  }
];

const CONCERN_TYPES = ['Noise', 'Dust', 'Blocked access', 'Traffic congestion', 'Damaged road', 'Unsafe walkway', 'Other'];

const CONCERNS = [
  { ref: 'FP-CR-26-0301', type: 'Noise', area: 'jelutong', station: 'jelutong', location: 'Lebuhraya Tun Dr Lim Chong Eu near Jelutong exit', date: '2026-10-08', status: 'resolved', reporter: 'u-com',
    desc: 'Loud drilling after 11 pm on weeknights. We cannot sleep.',
    replies: [{ from: 'Project Officer', date: '2026-10-10', text: 'Thank you. The contractor has been told to stop noisy works by 10:00 pm. We will check the site each night this week.' },
              { from: 'Project Officer', date: '2026-10-16', text: 'Night checks found no noisy works after 10:00 pm. We are closing this report. Please report again if it happens.' }] },
  { ref: 'FP-CR-26-0308', type: 'Noise', area: 'jelutong', station: 'jelutong', location: 'Jalan Jelutong, near the market', date: '2026-10-19', status: 'review', reporter: 'u-x1',
    desc: 'Generator running all night beside the walkway.', replies: [] },
  { ref: 'FP-CR-26-0315', type: 'Noise', area: 'jelutong', station: 'jelutong', location: 'Taman Jelutong flats', date: '2026-11-02', status: 'received', reporter: 'u-x2',
    desc: 'Banging noise from the site at 5 am on Sunday.', replies: [] },
  { ref: 'FP-CR-26-0304', type: 'Dust', area: 'gelugor', station: 'gelugor', location: 'Jalan Sultan Azlan Shah, near the flyover', date: '2026-10-12', status: 'review', reporter: 'u-x3',
    desc: 'Heavy dust on cars and shop fronts every afternoon.', internal: [{ by: 'Nurul Huda binti Ismail', date: '2026-10-13', text: 'Contractor asked to add a wheel wash at the site exit. Check again on 20 Oct.' }],
    replies: [{ from: 'Project Officer', date: '2026-10-14', text: 'Water spraying has been increased to four times a day. We are monitoring the dust level.' }] },
  { ref: 'FP-CR-26-0311', type: 'Dust', area: 'gelugor', station: 'gelugor', location: 'Lorong Sultan Azlan Shah', date: '2026-10-27', status: 'received', reporter: 'u-com',
    desc: 'Lorries leaving the site are dropping mud and dust on the road.', replies: [] },
  { ref: 'FP-CR-26-0316', type: 'Dust', area: 'gelugor', station: 'gelugor', location: 'Gelugor flyover bus stop', date: '2026-11-03', status: 'received', reporter: 'u-x4',
    desc: 'Dust blowing into the bus stop shelter. Elderly people waiting there are coughing.', replies: [] },
  { ref: 'FP-CR-26-0306', type: 'Blocked access', area: 'georgetown', station: 'komtar', location: 'Jalan Magazine, shop row', date: '2026-10-15', status: 'resolved', reporter: 'u-x5',
    desc: 'Barriers are blocking the entrance to our shop.', replies: [{ from: 'Project Officer', date: '2026-10-16', text: 'The barriers have been moved back by one metre so the entrance is clear.' }] },
  { ref: 'FP-CR-26-0313', type: 'Blocked access', area: 'georgetown', station: 'komtar', location: 'Back lane off Jalan Magazine', date: '2026-10-30', status: 'review', reporter: 'u-x6',
    desc: 'Lorry parked in the back lane, our delivery van cannot get in.', replies: [] },
  { ref: 'FP-CR-26-0309', type: 'Traffic congestion', area: 'bayanlepas', station: 'bayanlepas', location: 'Jalan Mahsuri', date: '2026-10-22', status: 'resolved', reporter: 'u-x7',
    desc: 'Traffic jam every evening at the diversion.', replies: [{ from: 'Project Officer', date: '2026-10-25', text: 'Traffic marshals are now on duty from 5:00 pm to 8:00 pm.' }] },
  { ref: 'FP-CR-26-0317', type: 'Traffic congestion', area: 'bayanlepas', station: 'airport', location: 'Jalan Lapangan Terbang', date: '2026-11-04', status: 'received', reporter: 'u-x8',
    desc: 'Worried about getting to the airport on time during the lane closure.', replies: [] },
  { ref: 'FP-CR-26-0310', type: 'Damaged road', area: 'sgnibong', station: 'sgnibong', location: 'Slip road to Sungai Nibong bus terminal', date: '2026-10-24', status: 'review', reporter: 'u-com',
    desc: 'Large pothole after the drain works. Motorcycles have to swerve.', replies: [{ from: 'Project Officer', date: '2026-10-26', text: 'Temporary patching done. Full resurfacing is planned from 9 November.' }] },
  { ref: 'FP-CR-26-0312', type: 'Unsafe walkway', area: 'jelutong', station: 'jelutong', location: 'Temporary walkway on Jalan Jelutong', date: '2026-10-29', status: 'received', reporter: 'u-x9',
    desc: 'The handrail is loose near the crossing.', replies: [] }
];

const ACCESS_TYPES = ['Delivery window', 'Temporary signage', 'Safe walkway', 'Other'];

const ACCESS_REQUESTS = [
  { id: 'FP-AR-26-0051', biz: 'b01', owner: 'u-biz', ownerName: 'Ahmad Faizal bin Rahman', type: 'Temporary signage', date: '2026-11-10', time: '9:00 am to 12:00 pm',
    details: 'Please allow a sign on the hoarding showing customers that we are open and where the side entrance is.', submitted: '2026-11-04', status: 'pending', remarks: '' },
  { id: 'FP-AR-26-0044', biz: 'b02', owner: 'u-biz', ownerName: 'Ahmad Faizal bin Rahman', type: 'Delivery window', date: '2026-11-03', time: '7:00 am to 8:00 am',
    details: 'Weekly cement delivery by 3-tonne lorry. Need the site entrance kept clear for 20 minutes.', submitted: '2026-10-28', status: 'approved',
    remarks: 'Approved. The flagman will hold works traffic from 7:00 am to 7:30 am every Tuesday. Please call the site office 30 minutes before.' },
  { id: 'FP-AR-26-0039', biz: 'b01', owner: 'u-biz', ownerName: 'Ahmad Faizal bin Rahman', type: 'Safe walkway', date: '2026-10-24', time: 'All day',
    details: 'Request a walkway directly to our front door.', submitted: '2026-10-20', status: 'rejected',
    remarks: 'We cannot open a walkway at the front while the pipe works continue. Signage to the side entrance can be provided instead - please submit a signage request.' },
  { id: 'FP-AR-26-0049', biz: 'b03', owner: 'u-other1', ownerName: 'Mohamed Ismail bin Kader', type: 'Delivery window', date: '2026-11-08', time: '10:30 pm to 11:00 pm',
    details: 'Night stock delivery while Jalan Magazine is closed. Need one van to enter.', submitted: '2026-11-02', status: 'pending', remarks: '' },
  { id: 'FP-AR-26-0052', biz: 'b07', owner: 'u-other5', ownerName: 'Wong Siew Lan', type: 'Temporary signage', date: '2026-11-11', time: 'All day',
    details: 'Sign at the diversion to show customers how to reach the shop row.', submitted: '2026-11-05', status: 'pending', remarks: '' },
  { id: 'FP-AR-26-0041', biz: 'b10', owner: 'u-other8', ownerName: 'Ooi Chee Keong', type: 'Other', date: '2026-10-29', time: '5:00 am to 6:00 am',
    details: 'Early morning flour delivery needs the loading bay for one hour.', submitted: '2026-10-25', status: 'approved',
    remarks: 'Approved for 5:00 am to 6:00 am. Use the loading bay on the market side only.' }
];

const STAFF_IDS = ['PO-0412', 'PO-0417', 'PO-0398', 'PO-0420'];

const PENDING_ACCOUNTS = [
  { id: 'pa1', name: 'Lim Kok Wai', email: 'kokwai.lim@example.com', role: 'business', premisesName: 'Lim Brothers Motor Workshop', area: 'gelugor', submitted: '2026-11-03', status: 'pending' },
  { id: 'pa2', name: 'Siti Aminah binti Yusof', email: 'siti.aminah@example.com', role: 'business', premisesName: 'Aminah Tailoring', area: 'jelutong', submitted: '2026-11-04', status: 'pending' },
  { id: 'pa3', name: 'Daniel Teoh Wei Jie', email: 'daniel.teoh@futurepenang.example', role: 'officer', officerId: 'PO-0417', submitted: '2026-11-02', status: 'pending' },
  { id: 'pa4', name: 'Kavitha a/p Ramasamy', email: 'kavitha.r@example.com', role: 'officer', officerId: 'PO-0533', submitted: '2026-11-05', status: 'pending' }
];

const NOTIFICATIONS = {
  community: [
    { id: 'n1', date: '2026-11-06', text: 'New road closure near Komtar: Jalan Magazine closed at night.', href: '#/notice/an-0141', read: false },
    { id: 'n2', date: '2026-11-05', text: 'Your report FP-CR-26-0310 has a new reply.', href: '#/tickets', read: false },
    { id: 'n3', date: '2026-11-01', text: 'Piling works at Gelugor station start today (one of your areas).', href: '#/notice/an-0142', read: true }
  ],
  business: [
    { id: 'n4', date: '2026-11-04', text: 'Your access request FP-AR-26-0051 was received and is waiting for review.', href: '#/access', read: false },
    { id: 'n5', date: '2026-10-29', text: 'Access request FP-AR-26-0044 was approved.', href: '#/access', read: false },
    { id: 'n6', date: '2026-10-26', text: 'Walkway change on Jalan Jelutong near your premises.', href: '#/notice/an-0139', read: true }
  ],
  businessPending: [
    { id: 'n7', date: '2026-11-03', text: 'We have received your registration. Approval usually takes 2 to 3 working days.', href: '#/account-status', read: false }
  ],
  officer: [
    { id: 'n8', date: '2026-11-05', text: 'New access request FP-AR-26-0052 from Bayan Baru Laundry Services.', href: '#/access/FP-AR-26-0052', read: false },
    { id: 'n9', date: '2026-11-04', text: '3 or more Dust reports in Gelugor - marked High priority.', href: '#/concerns', read: false },
    { id: 'n10', date: '2026-11-03', text: 'New concern report FP-CR-26-0316 (Dust, Gelugor).', href: '#/concerns', read: true }
  ],
  admin: [
    { id: 'n11', date: '2026-11-05', text: '4 accounts are waiting for approval.', href: '#/approvals', read: false },
    { id: 'n12', date: '2026-11-01', text: '2 announcements have ended and are marked Outdated.', href: '#/moderate', read: false }
  ]
};

const FAQS = [
  { q: 'What is FuturePenang?', a: 'FuturePenang shows construction updates for the Mutiara Line: road closures, detours, walkway changes and work schedules, and which businesses are open nearby.' },
  { q: 'Do I need an account?', a: 'No. Anyone can view the live map, announcements and the business directory. You need an account to get alerts for your area and to follow the reports you send.' },
  { q: 'How do I report a problem?', a: 'Choose "Report a problem" from the menu. It takes five short steps. You will get a reference number at the end. If someone is in danger right now, call 999.' },
  { q: 'How long until someone replies to my report?', a: 'We aim to reply within 3 working days. Reports about safety are looked at first.' },
  { q: 'I own a shop near the works. How do I show customers I am open?', a: 'Register as a business owner. After your account is approved, you can update your premises status, access route and parking, and ask for delivery windows or signage.' },
  { q: 'Why is a road shown as closed on the map but open when I get there?', a: 'Many closures only apply at night. Check the working hours in the announcement.' },
  { q: 'Who do I call?', a: `Call the hotline ${'1-800-00-0000'}, ${'Monday to Friday, 8:30 am to 5:30 pm'}.` }
];

/* All registered accounts (Authority Admin: Registered Users). */
const REGISTERED_USERS = [
  { id: 'u-com', name: 'Tan Mei Ling', email: 'meiling.tan@example.com', role: 'community', joined: '2026-09-14', status: 'active' },
  { id: 'u-biz', name: 'Ahmad Faizal bin Rahman', email: 'faizal.rahman@example.com', role: 'business', joined: '2026-08-30', status: 'active' },
  { id: 'u-off', name: 'Nurul Huda binti Ismail', email: 'nurul.huda@futurepenang.example', role: 'officer', joined: '2026-06-02', status: 'active' },
  { id: 'u-adm', name: 'Rajesh Kumar a/l Subramaniam', email: 'rajesh.kumar@futurepenang.example', role: 'admin', joined: '2026-05-11', status: 'active' },
  { id: 'u-r1', name: 'Mohamed Ismail bin Kader', email: 'ismail.kader@example.com', role: 'business', joined: '2026-08-12', status: 'active' },
  { id: 'u-r2', name: 'Wong Siew Lan', email: 'siewlan.wong@example.com', role: 'business', joined: '2026-09-02', status: 'active' },
  { id: 'u-r3', name: 'Ooi Chee Keong', email: 'cheekeong.ooi@example.com', role: 'business', joined: '2026-09-21', status: 'active' },
  { id: 'u-r4', name: 'Farah Nadia binti Yusof', email: 'farah.nadia@futurepenang.example', role: 'officer', joined: '2026-07-15', status: 'active' },
  { id: 'u-r5', name: 'Priya a/p Raman', email: 'priya.raman@example.com', role: 'community', joined: '2026-10-03', status: 'active' },
  { id: 'u-r6', name: 'Ahmad Zaki bin Osman', email: 'zaki.osman@example.com', role: 'community', joined: '2026-10-09', status: 'active' },
  { id: 'u-r7', name: 'Lee Wei Ming', email: 'weiming.lee@example.com', role: 'community', joined: '2026-09-28', status: 'deactivated', reason: 'Repeated abusive reports.' }
];

/* Who reported each concern (shown to project officers). */
const REPORTERS = {
  'u-com': { uid: 'CU-10001', name: 'Tan Mei Ling' },
  'u-biz': { uid: 'BO-20001', name: 'Ahmad Faizal bin Rahman' },
  'u-x1': { uid: 'CU-10023', name: 'Lee Chong Hock' },
  'u-x2': { uid: 'CU-10041', name: 'Siti Aishah binti Omar' },
  'u-x3': { uid: 'BO-20017', name: 'Ganesan a/l Muthu' },
  'u-x4': { uid: 'CU-10058', name: 'Chan Wai Kit' },
  'u-x5': { uid: 'BO-20009', name: 'Nor Azlina binti Hassan' },
  'u-x6': { uid: 'BO-20012', name: 'Teoh Beng Huat' },
  'u-x7': { uid: 'CU-10066', name: 'Kavitha a/p Rajan' },
  'u-x8': { uid: 'CU-10072', name: 'Mohd Hafiz bin Rahim' },
  'u-x9': { uid: 'CU-10085', name: 'Ong Mei Fong' },
  guest: { uid: 'Not logged in', name: 'Member of the public' }
};
/* When each problem happened (date and time range). */
const HAPPENED = {
  'FP-CR-26-0301': ['2026-10-07', '23:00', '01:00'], 'FP-CR-26-0308': ['2026-10-18', '22:00', '06:00'],
  'FP-CR-26-0315': ['2026-11-01', '05:00', '06:30'], 'FP-CR-26-0304': ['2026-10-12', '14:00', '17:00'],
  'FP-CR-26-0311': ['2026-10-27', '08:00', '10:00'], 'FP-CR-26-0316': ['2026-11-03', '07:30', '09:00']
};
CONCERNS.forEach(c => {
  const h = HAPPENED[c.ref];
  c.happened = c.happened || (h ? { date: h[0], from: h[1], to: h[2] } : { date: c.date, from: '09:00', to: '11:00' });
  c.replies.forEach(r => { if (!r.time) r.time = '10:30'; });
  (c.internal || []).forEach(r => { if (!r.time) r.time = '16:15'; });
});

/* Photo credits for the business photos (all from Wikimedia Commons, free licences). */
const PHOTO_CREDITS = {
  "b01": {
    "author": "Marufish from Alor Setar, Malaysia",
    "license": "CC BY-SA 2.0",
    "source": "https://commons.wikimedia.org/wiki/File:Penang_Kopitiam_(4635690987).jpg"
  },
  "b02": {
    "author": "Chongkian",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:DIY_World_Hardware_Trading.jpg"
  },
  "b03": {
    "author": "Con Fan Tan",
    "license": "CC BY 3.0",
    "source": "https://commons.wikimedia.org/wiki/File:A_Nasi_Kandar_restaurant_in_Machang_Bubuk,_Penang_during_movement_control.png"
  },
  "b04": {
    "author": "Paul Ng",
    "license": "CC BY-SA 3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Flexzoom_Optical,_Taman_Johor_Jaya_-_panoramio.jpg"
  },
  "b05": {
    "author": "Khalzuri Yazid from Petaling Jaya, Malaysia",
    "license": "CC BY-SA 2.0",
    "source": "https://commons.wikimedia.org/wiki/File:Little_India,_Penang_-_Malaysia_(4835026366).jpg"
  },
  "b06": {
    "author": "Cerevisae",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Asajaya_public_health_clinic_main_building.jpg"
  },
  "b07": {
    "author": "Chongkian",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Wawasan_Laundry.jpg"
  },
  "b08": {
    "author": "Chongkian",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Ngai_Wah_Printing_Co.jpg"
  },
  "b09": {
    "author": "CEphoto, Uwe Aranas",
    "license": "CC BY-SA 3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Gombak_Malaysia_Tyre-repair-shop-01.jpg"
  },
  "b10": {
    "author": "Chongkian",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:D%27Melati_Bakery.jpg"
  },
  "b11": {
    "author": "Jeanies",
    "license": "CC BY 3.0",
    "source": "https://commons.wikimedia.org/wiki/File:Seafood_Restaurant_-_panoramio.jpg"
  }
};
