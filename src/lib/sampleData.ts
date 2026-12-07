import { MisJob, SopDocument } from './types';

export const SAMPLE_RFQS = [
  {
    label: 'Multi-Product (Boxes + Bags)',
    text: 'Hi team, we need 50,000 luxury perfume folding cartons on 350gsm FBB (4C CMYK + Pantone gold, matte lamination + spot UV) AND 20,000 retail paper shopping bags on 250gsm Kraft (2C gold foil + rope handles). Deliver Dubai within 12 days. — Tariq Al Mansoori, Mirage Scents LLC',
  },
  {
    label: 'Perfume Boxes (Dubai)',
    text: 'Hi team, need 50,000 luxury perfume folding cartons. Board: 350gsm FBB, 4-color CMYK + 1 Pantone gold + matte lamination & spot UV. Need delivery in Dubai within 10 days. — Tariq Al Mansoori, Mirage Scents LLC',
  },
  {
    label: 'Food Packaging Sleeves',
    text: 'Hello, looking for urgent quote on 25,000 frozen meal sleeves. Material 300gsm Kraft or Art Card? 4+0 printing, moisture coating. Deliver to Sharjah industrial area next Friday. Contact: Priya Nair (FreshBite Foods).',
  },
  {
    label: 'Pharma Leaflets & Cartons',
    text: 'RFQ: 120,000 medicine outer cartons on 300gsm Duplex Grey Back, 2-color offset print, aqueous varnish + Braille embossing. Delivery Jebel Ali. No artwork dimensions attached yet. — MedCore Pharma',
  },
];

export function createSeedJobs(userId: string): Omit<MisJob, 'id'>[] {
  const now = Date.now();
  const day = 86_400_000;

  return [
    {
      userId,
      clientName: 'Mirage Scents LLC',
      productType: 'Perfume Folding Cartons',
      substrate: '350gsm FBB',
      quantity: 50000,
      colors: '4C + Pantone Gold',
      finishes: 'Matte Lamination + Spot UV',
      targetDeliveryDays: 10,
      estimatedRevenueAed: 28500,
      wastePercent: 3.2,
      status: 'In Production',
      missingDetails: [],
      notes: 'Approved wet-proof color match delta-E < 1.5.',
      createdAt: now - 1 * day,
    },
    {
      userId,
      clientName: 'Al Noor Confectionery',
      productType: 'Gift Sweet Boxes',
      substrate: '400gsm Art Card',
      quantity: 30000,
      colors: '4C CMYK + Metallic Silver',
      finishes: 'Foil Stamping + Die-Cut',
      targetDeliveryDays: 12,
      estimatedRevenueAed: 24000,
      wastePercent: 4.8,
      status: 'Quality Check',
      missingDetails: [],
      notes: 'Foil registration inspected across 3 press batches.',
      createdAt: now - 2 * day,
    },
    {
      userId,
      clientName: 'FreshBite Foods',
      productType: 'Frozen Meal Sleeves',
      substrate: '300gsm Art Card',
      quantity: 25000,
      colors: '4C CMYK',
      finishes: 'Moisture Barrier Coating',
      targetDeliveryDays: 7,
      estimatedRevenueAed: 11200,
      wastePercent: 2.1,
      status: 'Dispatched',
      missingDetails: [],
      notes: 'Delivered ahead of schedule to Sharjah.',
      createdAt: now - 3 * day,
    },
    {
      userId,
      clientName: 'MedCore Pharma',
      productType: 'Pharmaceutical Cartons',
      substrate: '300gsm Duplex',
      quantity: 120000,
      colors: '2C Offset',
      finishes: 'Aqueous Varnish + Braille',
      targetDeliveryDays: 14,
      estimatedRevenueAed: 34500,
      wastePercent: 5.9,
      status: 'Prepress',
      missingDetails: ['Exact carton dimensions'],
      notes: 'Waiting on dieline confirmation from QA.',
      createdAt: now - 4 * day,
    },
    {
      userId,
      clientName: 'Desert Roast Coffee',
      productType: 'Coffee Pouch Sleeves',
      substrate: '320gsm Kraft',
      quantity: 40000,
      colors: '3C Pantone',
      finishes: 'Uncoated Tactile',
      targetDeliveryDays: 9,
      estimatedRevenueAed: 16800,
      wastePercent: 3.9,
      status: 'Dispatched',
      missingDetails: [],
      notes: 'Repeat monthly contract.',
      createdAt: now - 5 * day,
    },
    {
      userId,
      clientName: 'Zara Luxe Cosmetics',
      productType: 'Serum Packaging Boxes',
      substrate: '350gsm FBB',
      quantity: 75000,
      colors: '4C + 2 Spot Colors',
      finishes: 'Soft-Touch Lamination + Emboss',
      targetDeliveryDays: 11,
      estimatedRevenueAed: 42000,
      wastePercent: 4.4,
      status: 'In Production',
      missingDetails: [],
      notes: 'Using spectrophotometer closed-loop ink control.',
      createdAt: now - 6 * day,
    },
    {
      userId,
      clientName: 'Gulf Electronics',
      productType: 'Accessory Retail Cartons',
      substrate: '350gsm Duplex',
      quantity: 60000,
      colors: '4C CMYK',
      finishes: 'Gloss Varnish + Window Patch',
      targetDeliveryDays: 15,
      estimatedRevenueAed: 26400,
      wastePercent: 6.4,
      status: 'Pending',
      missingDetails: ['Window PET thickness spec'],
      notes: 'High makeready waste flagged on previous Duplex batch.',
      createdAt: now - 7 * day,
    },
    {
      userId,
      clientName: 'Emirates Dates Co.',
      productType: 'Ramadan Gift Hampers',
      substrate: '400gsm Art Card',
      quantity: 20000,
      colors: '4C + Gold Foil',
      finishes: 'Hot Foil + Rigid Sleeve',
      targetDeliveryDays: 8,
      estimatedRevenueAed: 31000,
      wastePercent: 2.7,
      status: 'Dispatched',
      missingDetails: [],
      notes: 'VIP export batch cleared.',
      createdAt: now - 8 * day,
    },
    {
      userId,
      clientName: 'VitalCare Supplements',
      productType: 'Bottle Outer Cartons',
      substrate: '350gsm FBB',
      quantity: 45000,
      colors: '4C CMYK',
      finishes: 'Matte Varnish',
      targetDeliveryDays: 10,
      estimatedRevenueAed: 19500,
      wastePercent: 2.4,
      status: 'Quality Check',
      missingDetails: [],
      notes: 'Barcode grading passed ISO Grade A.',
      createdAt: now - 9 * day,
    },
    {
      userId,
      clientName: 'Urban Bakery UAE',
      productType: 'Pastry Takeaway Boxes',
      substrate: '320gsm Kraft',
      quantity: 80000,
      colors: '2C Flexo/Offset',
      finishes: 'Food-Grade Grease Barrier',
      targetDeliveryDays: 7,
      estimatedRevenueAed: 21800,
      wastePercent: 3.1,
      status: 'In Production',
      missingDetails: [],
      notes: 'Scheduled on Press #2.',
      createdAt: now - 10 * day,
    },
    {
      userId,
      clientName: 'Oasis Skincare',
      productType: 'Cream Jar Sleeves',
      substrate: '300gsm Art Card',
      quantity: 18000,
      colors: '4C + Spot UV',
      finishes: 'Matte Lamination',
      targetDeliveryDays: 6,
      estimatedRevenueAed: 9800,
      wastePercent: 2.9,
      status: 'Pending',
      missingDetails: ['Barcode artwork file'],
      notes: 'Waiting on updated SKU list.',
      createdAt: now - 11 * day,
    },
    {
      userId,
      clientName: 'Royal Tea House',
      productType: 'Loose Leaf Tin Cartons',
      substrate: '350gsm FBB',
      quantity: 35000,
      colors: '4C + Pantone Green',
      finishes: 'Emboss + Gold Foil',
      targetDeliveryDays: 13,
      estimatedRevenueAed: 27300,
      wastePercent: 3.5,
      status: 'Prepress',
      missingDetails: [],
      notes: 'Plates imaged and verified.',
      createdAt: now - 12 * day,
    },
  ];
}

export const SAMPLE_SOPS: SopDocument[] = [
  {
    id: 'makeready-sop',
    title: 'Press Makeready & Color Calibration SOP (SOP-PR-04)',
    category: 'Production & Color Control',
    content: `DOCUMENT ID: SOP-PR-04 | Press Makeready & Color Calibration Standard

SECTION 1: PRE-RUN SUBSTRATE & PLATE CHECK
1.1 Before mounting plates, verify substrate GSM and caliper tolerance (+/- 5%) against the MIS Job Ticket.
1.2 Confirm ink batch expiration dates and viscosity reading (18–22 seconds on Zahn Cup #2 for aqueous coatings).
1.3 Inspect plate barcode against the MIS job number before locking cylinders.

SECTION 2: SPECTROPHOTOMETER & DELTA-E TARGETS
2.1 Calibrate the inline/handheld spectrophotometer on the white ceramic tile at the start of every shift.
2.2 Standard CMYK Delta-E (dE 2000) tolerance: <= 2.0 for commercial packaging, <= 1.5 for luxury cosmetic/perfume brands.
2.3 Brand Spot / Pantone colors must stay within dE <= 1.5 across the full sheet width.
2.4 Target makeready sheet waste must not exceed 4.0% on FBB or Art Card runs. If waste exceeds 5.0%, pause run and inspect blanket tension and dampening balance.

SECTION 3: FIRST-ARTICLE SIGN-OFF & ESCALATION
3.1 Operator must pull 3 consecutive clean sheets after color lock and submit one signed sheet to QA.
3.2 If color drift exceeds dE 2.5 during production, stop press immediately, clean ink fountains, and log a Quality Deviation Ticket in the MIS.
3.3 For structural die-cut cracking on 350gsm+ FBB, check creasing matrix width and escalate to Finishing Lead.`,
  },
  {
    id: 'qa-checklist-sop',
    title: 'Finished Goods QA & Dispatch SOP (SOP-QA-09)',
    category: 'Quality Assurance & Logistics',
    content: `DOCUMENT ID: SOP-QA-09 | Finished Goods Inspection & Dispatch

SECTION 1: VISUAL & BARCODE INSPECTION
1.1 Sample 20 cartons per pallet using AQL 1.5 inspection protocol.
1.2 Verify EAN-13 / QR barcodes using handheld verifier: minimum acceptable rating is ISO/ANSI Grade B (Grade A required for pharmaceutical accounts).
1.3 Check matte/soft-touch lamination edges for peeling after 24-hour curing window.

SECTION 2: RUB, ADHESION & MOISTURE TESTS
2.1 Perform 50-cycle Sutherland rub test on UV/varnish surfaces; zero ink transfer allowed.
2.2 Side-seam glue tear test: fiber tear must occur across 100% of glued flap surface after 15 minutes of compression.

SECTION 3: PACKING & DISPATCH RELEASE
3.1 Each corrugated outer shipper must display MIS Job ID, SKU, quantity, batch date, and QA stamp.
3.2 Never release partial shipments without written approval from Sales Operations in the MIS.`,
  },
];
