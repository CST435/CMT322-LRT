/* FuturePenang: fixed lists and sample content used by the pages.
   Lists marked "Filled from the API" start empty and are loaded by api.js. */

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

/* Filled from the API by api.js. */
const BUSINESSES = [];
const ACCESS_REQUESTS = [];
const PENDING_ACCOUNTS = [];
const CONCERNS = [];

const CONCERN_TYPES = ['Noise', 'Dust', 'Blocked access', 'Traffic congestion', 'Damaged road', 'Unsafe walkway', 'Other'];

const ACCESS_TYPES = ['Delivery window', 'Temporary signage', 'Safe walkway', 'Other'];

const STAFF_IDS = ['PO-0412', 'PO-0417', 'PO-0398', 'PO-0420'];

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

/* Photo credits for images/premises/<key>.jpg (all from Wikimedia Commons, free licences). */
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
