/* FuturePenang: site content and fixed lists used by the pages.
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

/* Areas the community user gets alerts for (My Areas). */
const MY_AREAS = { community: ['jelutong', 'gelugor'], business: ['jelutong', 'gelugor'] };

/* Filled from the API by api.js. */
const ANNOUNCEMENTS = [];
const BUSINESSES = [];
const ACCESS_REQUESTS = [];
const PENDING_ACCOUNTS = [];
const CONCERNS = [];

const CONCERN_TYPES = ['Noise', 'Dust', 'Blocked access', 'Traffic congestion', 'Damaged road', 'Unsafe walkway', 'Other'];

const ACCESS_TYPES = ['Delivery window', 'Temporary signage', 'Safe walkway', 'Other'];

const FAQS = [
  { q: 'What is FuturePenang?', a: 'FuturePenang shows construction updates for the Mutiara Line: road closures, detours, walkway changes and work schedules, and which businesses are open nearby.' },
  { q: 'Do I need an account?', a: 'No. Anyone can view the live map, announcements and the business directory. You need an account to get alerts for your area and to follow the reports you send.' },
  { q: 'How do I report a problem?', a: 'Choose "Report a problem" from the menu. It takes five short steps. You will get a reference number at the end. If someone is in danger right now, call 999.' },
  { q: 'How long until someone replies to my report?', a: 'We aim to reply within 3 working days. Reports about safety are looked at first.' },
  { q: 'I own a shop near the works. How do I show customers I am open?', a: 'Register as a business owner. After your account is approved, you can update your premises status, access route and parking, and ask for delivery windows or signage.' },
  { q: 'Why is a road shown as closed on the map but open when I get there?', a: 'Many closures only apply at night. Check the working hours in the announcement.' },
  { q: 'Who do I call?', a: `Call the hotline ${'1-800-00-0000'}, ${'Monday to Friday, 8:30 am to 5:30 pm'}.` }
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
