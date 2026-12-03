require('dotenv').config()
const mongoose = require('mongoose')

// Models
const User = require('../models/User')
const Cluster = require('../models/Cluster')
const Artisan = require('../models/Artisan')
const Supplier = require('../models/Supplier')
const Material = require('../models/Material')
const Product = require('../models/Product')
const BillOfMaterials = require('../models/BillOfMaterials')
const Order = require('../models/Order')
const ProductionPlan = require('../models/ProductionPlan')
const ProductionTask = require('../models/ProductionTask')
const QualityInspection = require('../models/QualityInspection')
const Attendance = require('../models/Attendance')
const Payment = require('../models/Payment')
const InventoryTransaction = require('../models/InventoryTransaction')
const PurchaseOrder = require('../models/PurchaseOrder')
const AuditLog = require('../models/AuditLog')

// ─── Helpers ────────────────────────────────────────────────────────────────

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

function monthsAgo(n) {
  const d = new Date()
  d.setMonth(d.getMonth() - n)
  return d
}

/** Return the last N weekday dates (Mon-Fri), starting from today going back */
function lastNWeekdays(n) {
  const dates = []
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  while (dates.length < n) {
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6) dates.push(new Date(d))
    d.setDate(d.getDate() - 1)
  }
  return dates
}

// ─── Main Seed ───────────────────────────────────────────────────────────────

async function seed() {
  await mongoose.connect(process.env.MONGO_URI)
  console.log('[seed] Connected to MongoDB')

  // ── 1. Clear all collections ──────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Cluster.deleteMany({}),
    Artisan.deleteMany({}),
    Supplier.deleteMany({}),
    Material.deleteMany({}),
    Product.deleteMany({}),
    BillOfMaterials.deleteMany({}),
    Order.deleteMany({}),
    ProductionPlan.deleteMany({}),
    ProductionTask.deleteMany({}),
    QualityInspection.deleteMany({}),
    Attendance.deleteMany({}),
    Payment.deleteMany({}),
    InventoryTransaction.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    AuditLog.deleteMany({}),
  ])
  console.log('[seed] Cleared all collections')

  // ── 2. Clusters ───────────────────────────────────────────────────────────
  const [clusterBamboo, clusterHandloom, clusterPottery] = await Cluster.create([
    {
      name: 'Kottravai Bamboo Cluster',
      code: 'KBC',
      location: { village: 'Kottravai', district: 'Coimbatore', state: 'Tamil Nadu', pincode: '641001' },
      specialization: ['Bamboo Crafts', 'Cane Weaving', 'Basket Making'],
      description: 'Specialised bamboo and cane craft cluster in Coimbatore district.',
      contactEmail: 'kbc@gramvikas.ai',
      contactPhone: '9800000001',
    },
    {
      name: 'Bhavani Handloom Cluster',
      code: 'BHC',
      location: { village: 'Bhavani', district: 'Erode', state: 'Tamil Nadu', pincode: '638301' },
      specialization: ['Handloom Weaving', 'Cotton Textiles', 'Silk Weaving', 'Natural Dyeing'],
      description: 'Traditional handloom weaving cluster based in Erode district.',
      contactEmail: 'bhc@gramvikas.ai',
      contactPhone: '9800000002',
    },
    {
      name: 'Thanjavur Pottery Cluster',
      code: 'TPC',
      location: { village: 'Thanjavur', district: 'Thanjavur', state: 'Tamil Nadu', pincode: '613001' },
      specialization: ['Pottery', 'Clay Craft', 'Terracotta'],
      description: 'Heritage pottery and terracotta craft cluster in Thanjavur.',
      contactEmail: 'tpc@gramvikas.ai',
      contactPhone: '9800000003',
    },
  ])
  console.log('[seed] 3 clusters created')

  // ── 3. Users (plain passwords — pre-save hook hashes them) ────────────────
  const adminUser = await User.create({
    name: 'Admin GramVikas',
    email: 'admin@gramvikas.ai',
    password: 'Admin@123',
    role: 'super_admin',
    phone: '9900000001',
  })

  const managerUser = await User.create({
    name: 'Manager Bamboo',
    email: 'manager@gramvikas.ai',
    password: 'Manager@123',
    role: 'cluster_manager',
    clusterId: clusterBamboo._id,
    phone: '9900000002',
  })

  const managerUser2 = await User.create({
    name: 'Manager Handloom',
    email: 'manager2@gramvikas.ai',
    password: 'Manager@123',
    role: 'cluster_manager',
    clusterId: clusterHandloom._id,
    phone: '9900000003',
  })

  const managerUser3 = await User.create({
    name: 'Manager Pottery',
    email: 'manager3@gramvikas.ai',
    password: 'Manager@123',
    role: 'cluster_manager',
    clusterId: clusterPottery._id,
    phone: '9900000004',
  })

  const supervisorUser = await User.create({
    name: 'Supervisor Bamboo',
    email: 'supervisor@gramvikas.ai',
    password: 'Super@123',
    role: 'supervisor',
    clusterId: clusterBamboo._id,
    phone: '9900000005',
  })

  const customerUser = await User.create({
    name: 'Chennai Handicrafts Exports',
    email: 'customer@gramvikas.ai',
    password: 'Customer@123',
    role: 'customer',
    phone: '9900000007',
  })

  // Update cluster managerId references
  await Cluster.findByIdAndUpdate(clusterBamboo._id, { managerId: managerUser._id })
  await Cluster.findByIdAndUpdate(clusterHandloom._id, { managerId: managerUser2._id })
  await Cluster.findByIdAndUpdate(clusterPottery._id, { managerId: managerUser3._id })

  console.log('[seed] 7 users created (artisan user created after artisans)')

  // ── 4. Artisans — created sequentially so artisanCode counter stays unique ──
  async function mkArtisan(data) { return Artisan.create(data) }

  // Bamboo artisans (7)
  const bambooArtisanDocs = []
  for (const a of [
    { clusterId: clusterBamboo._id, name: 'Murugan S',      phone: '9811000001', skills: ['basket_weaving','bamboo_splitting','frame_making'],      wageType: 'piece_rate', dailyWage: 25,  experienceYears: 8  },
    { clusterId: clusterBamboo._id, name: 'Lakshmi D',      phone: '9811000002', skills: ['basket_weaving','finishing','quality_inspection'],         wageType: 'piece_rate', dailyWage: 22,  experienceYears: 5  },
    { clusterId: clusterBamboo._id, name: 'Selvam R',       phone: '9811000003', skills: ['bamboo_splitting','frame_making','cane_weaving'],           wageType: 'daily',      dailyWage: 450, experienceYears: 10 },
    { clusterId: clusterBamboo._id, name: 'Kavitha M',      phone: '9811000004', skills: ['basket_weaving','cane_weaving','finishing'],                wageType: 'piece_rate', dailyWage: 20,  experienceYears: 3  },
    { clusterId: clusterBamboo._id, name: 'Anbu T',         phone: '9811000005', skills: ['frame_making','bamboo_splitting','product_assembly'],        wageType: 'daily',      dailyWage: 400, experienceYears: 6  },
    { clusterId: clusterBamboo._id, name: 'Devi P',         phone: '9811000006', skills: ['basket_weaving','natural_dyeing','finishing'],               wageType: 'piece_rate', dailyWage: 18,  experienceYears: 2  },
    { clusterId: clusterBamboo._id, name: 'Ramesh K',       phone: '9811000007', skills: ['bamboo_splitting','frame_making','cane_weaving'],            wageType: 'daily',      dailyWage: 420, experienceYears: 7  },
  ]) bambooArtisanDocs.push(await mkArtisan(a))

  // Handloom artisans (7)
  const handloomArtisanDocs = []
  for (const a of [
    { clusterId: clusterHandloom._id, name: 'Ponni S',       phone: '9822000001', skills: ['warp_setting','loom_weaving','pattern_design'],          wageType: 'piece_rate', dailyWage: 35,  experienceYears: 12 },
    { clusterId: clusterHandloom._id, name: 'Malar R',       phone: '9822000002', skills: ['loom_weaving','natural_dyeing','finishing'],               wageType: 'piece_rate', dailyWage: 30,  experienceYears: 7  },
    { clusterId: clusterHandloom._id, name: 'Senthil V',     phone: '9822000003', skills: ['silk_weaving','pattern_design','loom_weaving'],            wageType: 'daily',      dailyWage: 550, experienceYears: 15 },
    { clusterId: clusterHandloom._id, name: 'Vani M',        phone: '9822000004', skills: ['warp_setting','cotton_spinning','loom_weaving'],           wageType: 'piece_rate', dailyWage: 28,  experienceYears: 4  },
    { clusterId: clusterHandloom._id, name: 'Karthi P',      phone: '9822000005', skills: ['loom_weaving','quality_inspection','finishing'],           wageType: 'daily',      dailyWage: 480, experienceYears: 9  },
    { clusterId: clusterHandloom._id, name: 'Sumathi G',     phone: '9822000006', skills: ['natural_dyeing','cotton_spinning','warp_setting'],         wageType: 'piece_rate', dailyWage: 25,  experienceYears: 3  },
    { clusterId: clusterHandloom._id, name: 'Balamurugan T', phone: '9822000007', skills: ['silk_weaving','loom_weaving','pattern_design'],            wageType: 'daily',      dailyWage: 520, experienceYears: 11 },
  ]) handloomArtisanDocs.push(await mkArtisan(a))

  // Pottery artisans (6)
  const potteryArtisanDocs = []
  for (const a of [
    { clusterId: clusterPottery._id, name: 'Chinnaraj P', phone: '9833000001', skills: ['clay_preparation','wheel_throwing','kiln_firing'],           wageType: 'daily',      dailyWage: 380, experienceYears: 15 },
    { clusterId: clusterPottery._id, name: 'Saroja M',    phone: '9833000002', skills: ['hand_building','clay_preparation','surface_finishing'],       wageType: 'piece_rate', dailyWage: 28,  experienceYears: 6  },
    { clusterId: clusterPottery._id, name: 'Velu K',      phone: '9833000003', skills: ['wheel_throwing','kiln_firing','glazing'],                     wageType: 'daily',      dailyWage: 420, experienceYears: 12 },
    { clusterId: clusterPottery._id, name: 'Kamala D',    phone: '9833000004', skills: ['surface_finishing','natural_dyeing','hand_building'],         wageType: 'piece_rate', dailyWage: 22,  experienceYears: 4  },
    { clusterId: clusterPottery._id, name: 'Pandi R',     phone: '9833000005', skills: ['clay_preparation','wheel_throwing','surface_finishing'],      wageType: 'daily',      dailyWage: 360, experienceYears: 8  },
    { clusterId: clusterPottery._id, name: 'Thanga S',    phone: '9833000006', skills: ['kiln_firing','glazing','quality_inspection'],                 wageType: 'daily',      dailyWage: 400, experienceYears: 10 },
  ]) potteryArtisanDocs.push(await mkArtisan(a))

  // Create artisan user linked to bambooArtisans[0]
  const artisanUser = await User.create({
    name: bambooArtisanDocs[0].name,
    email: 'artisan@gramvikas.ai',
    password: 'Artisan@123',
    role: 'artisan',
    clusterId: clusterBamboo._id,
    artisanId: bambooArtisanDocs[0]._id,
    phone: '9900000006',
  })
  // Link back artisan userId
  await Artisan.findByIdAndUpdate(bambooArtisanDocs[0]._id, { userId: artisanUser._id })

  console.log('[seed] 20 artisans created')

  // ── 5. Suppliers ──────────────────────────────────────────────────────────
  const [supBamboo1, supBamboo2, supHandloom1, supHandloom2, supPottery1, supPottery2] = await (async () => {
    const r = []
    for (const s of [
      { name:'Tamil Bamboo Traders',    clusterId:clusterBamboo._id,    contactPerson:'Arun Kumar', phone:'9844000001', email:'tbt@example.com', address:'Coimbatore, TN', materialCategories:['Bamboo','Cane','Natural Fiber'], rating:4 },
      { name:'Coimbatore Craft Supplies',clusterId:clusterBamboo._id,  contactPerson:'Priya Rajan',phone:'9844000002', email:'ccs@example.com', address:'Coimbatore, TN', materialCategories:['Natural Dyes','Finishing Materials'], rating:4 },
      { name:'Erode Cotton Yarn Traders',clusterId:clusterHandloom._id,contactPerson:'Ravi Shankar',phone:'9855000001',email:'ecyt@example.com', address:'Erode, TN',       materialCategories:['Cotton Yarn','Silk Thread'], rating:5 },
      { name:'Natural Dye Craft Co',    clusterId:clusterHandloom._id, contactPerson:'Meena Devi',  phone:'9855000002',email:'ndcc@example.com', address:'Erode, TN',       materialCategories:['Indigo Dye','Mordant'], rating:4 },
      { name:'Thanjavur Clay Suppliers', clusterId:clusterPottery._id, contactPerson:'Gopal Raj',   phone:'9866000001',email:'tcs@example.com',  address:'Thanjavur, TN',   materialCategories:['Red Clay','White Clay'], rating:4 },
      { name:'Pottery Glaze & Pigments', clusterId:clusterPottery._id, contactPerson:'Selvi M',     phone:'9866000002',email:'pgp@example.com',  address:'Thanjavur, TN',   materialCategories:['Glazing Materials','Natural Pigments'], rating:3 },
    ]) r.push(await Supplier.create(s))
    return r
  })()
  console.log('[seed] 6 suppliers created')

  // ── 6. Materials — sequential creation to avoid auto-code race ─────────────
  async function mkMat(d) { return Material.create(d) }
  const matBambooPoles   = await mkMat({ name:'Raw Bamboo Poles',       clusterId:clusterBamboo._id,    category:'Raw Material', unit:'kg',    unitPrice:45,  currentStock:320, minimumStock:200, supplierId:supBamboo1._id,    description:'High-quality raw bamboo poles for craft making' })
  const matCaneStrips    = await mkMat({ name:'Natural Cane Strips',     clusterId:clusterBamboo._id,    category:'Raw Material', unit:'kg',    unitPrice:130, currentStock:55,  minimumStock:60,  supplierId:supBamboo1._id,    description:'Processed natural cane strips for weaving' })
  const matNatDyeBamboo  = await mkMat({ name:'Natural Dye Assorted',    clusterId:clusterBamboo._id,    category:'Finishing',    unit:'litre', unitPrice:350, currentStock:6,   minimumStock:10,  supplierId:supBamboo2._id,    description:'Assorted natural dyes for bamboo products' })
  const matVarnish       = await mkMat({ name:'Bamboo Varnish',          clusterId:clusterBamboo._id,    category:'Finishing',    unit:'litre', unitPrice:280, currentStock:3,   minimumStock:15,  supplierId:supBamboo2._id,    description:'Protective varnish coat for bamboo surfaces' })
  const matJuteTwine     = await mkMat({ name:'Jute Twine',              clusterId:clusterBamboo._id,    category:'Raw Material', unit:'kg',    unitPrice:90,  currentStock:40,  minimumStock:30,  supplierId:supBamboo1._id,    description:'Natural jute twine for binding and decoration' })
  const matCottonYarn    = await mkMat({ name:'Cotton Yarn 20s',          clusterId:clusterHandloom._id,  category:'Yarn',         unit:'kg',    unitPrice:180, currentStock:120, minimumStock:80,  supplierId:supHandloom1._id,   description:'20s count cotton yarn for handloom weaving' })
  const matSilkThread    = await mkMat({ name:'Pure Silk Thread',         clusterId:clusterHandloom._id,  category:'Yarn',         unit:'kg',    unitPrice:950, currentStock:15,  minimumStock:20,  supplierId:supHandloom1._id,   description:'Premium pure silk thread for silk weaving' })
  const matIndigoDye     = await mkMat({ name:'Indigo Natural Dye',       clusterId:clusterHandloom._id,  category:'Dye',          unit:'kg',    unitPrice:480, currentStock:8,   minimumStock:12,  supplierId:supHandloom2._id,   description:'Natural indigo dye extract for fabric dyeing' })
  const matAlumMordant   = await mkMat({ name:'Alum Mordant',              clusterId:clusterHandloom._id,  category:'Chemical',     unit:'kg',    unitPrice:120, currentStock:25,  minimumStock:15,  supplierId:supHandloom2._id,   description:'Alum mordant for fixing natural dyes' })
  const matSyntheticFixer= await mkMat({ name:'Synthetic Fixing Agent',   clusterId:clusterHandloom._id,  category:'Chemical',     unit:'kg',    unitPrice:350, currentStock:5,   minimumStock:8,   supplierId:supHandloom2._id,   description:'Synthetic colour fixing agent for textiles' })
  const matRedClay       = await mkMat({ name:'Red Clay',                  clusterId:clusterPottery._id,   category:'Clay',         unit:'kg',    unitPrice:25,  currentStock:800, minimumStock:300, supplierId:supPottery1._id,    description:'High-grade red clay for pottery and terracotta' })
  const matWhiteKaolin   = await mkMat({ name:'White Kaolin Clay',         clusterId:clusterPottery._id,   category:'Clay',         unit:'kg',    unitPrice:45,  currentStock:200, minimumStock:100, supplierId:supPottery1._id,    description:'Fine white kaolin clay for refined pottery' })
  const matNatPigments   = await mkMat({ name:'Natural Pigments',          clusterId:clusterPottery._id,   category:'Pigment',      unit:'kg',    unitPrice:380, currentStock:12,  minimumStock:20,  supplierId:supPottery2._id,    description:'Natural mineral pigments for hand-painting' })
  const matClearGlaze    = await mkMat({ name:'Clear Glaze',               clusterId:clusterPottery._id,   category:'Finishing',    unit:'litre', unitPrice:420, currentStock:18,  minimumStock:25,  supplierId:supPottery2._id,    description:'Clear food-safe glaze for pottery finishing' })
  const matTerracottaSlip= await mkMat({ name:'Terracotta Slip',           clusterId:clusterPottery._id,   category:'Finishing',    unit:'litre', unitPrice:180, currentStock:40,  minimumStock:30,  supplierId:supPottery1._id,    description:'Terracotta slip for surface treatment' })
  void matSyntheticFixer // used in BOM indirectly
  console.log('[seed] 15 materials created')

  // ── 7. Products — sequential creation ────────────────────────────────────
  async function mkProd(d) { return Product.create(d) }
  const prodBasket      = await mkProd({ name:'Bamboo Basket (Medium)',    clusterId:clusterBamboo._id,    category:'Bamboo & Cane Products', unitPrice:180,  unit:'piece', minOrderQty:10, leadTimeDays:20, description:'Handwoven medium bamboo basket for storage and gifting' })
  const prodTray        = await mkProd({ name:'Bamboo Serving Tray',       clusterId:clusterBamboo._id,    category:'Bamboo & Cane Products', unitPrice:250,  unit:'piece', minOrderQty:5,  leadTimeDays:15, description:'Eco-friendly bamboo serving tray with natural finish' })
  const prodLamp        = await mkProd({ name:'Cane Floor Lamp',           clusterId:clusterBamboo._id,    category:'Bamboo & Cane Products', unitPrice:850,  unit:'piece', minOrderQty:2,  leadTimeDays:25, description:'Handcrafted cane floor lamp with jute detailing' })
  const prodPlacemat    = await mkProd({ name:'Bamboo Placemat Set',       clusterId:clusterBamboo._id,    category:'Bamboo & Cane Products', unitPrice:320,  unit:'set',   minOrderQty:10, leadTimeDays:12, description:'Set of 4 bamboo placemats with natural dye finish' })
  const prodSaree       = await mkProd({ name:'Bhavani Cotton Saree',      clusterId:clusterHandloom._id,  category:'Handloom & Textiles',    unitPrice:850,  unit:'piece', minOrderQty:5,  leadTimeDays:30, description:'Traditional Bhavani handloom cotton saree with zari border' })
  const prodTableRunner = await mkProd({ name:'Handloom Table Runner',     clusterId:clusterHandloom._id,  category:'Handloom & Textiles',    unitPrice:320,  unit:'piece', minOrderQty:10, leadTimeDays:20, description:'Handwoven cotton table runner with traditional motifs' })
  const prodDupatta     = await mkProd({ name:'Silk-Cotton Dupatta',       clusterId:clusterHandloom._id,  category:'Handloom & Textiles',    unitPrice:1200, unit:'piece', minOrderQty:3,  leadTimeDays:35, description:'Lightweight silk-cotton blend dupatta with natural indigo dye' })
  const prodToteBag     = await mkProd({ name:'Handloom Tote Bag',         clusterId:clusterHandloom._id,  category:'Jute & Textile Bags',    unitPrice:180,  unit:'piece', minOrderQty:25, leadTimeDays:15, description:'Eco-friendly handloom cotton tote bag' })
  const prodWaterPot    = await mkProd({ name:'Terracotta Water Pot',      clusterId:clusterPottery._id,   category:'Pottery & Clay Products',unitPrice:280,  unit:'piece', minOrderQty:5,  leadTimeDays:21, description:'Traditional terracotta water pot for natural cooling' })
  const prodClayVase    = await mkProd({ name:'Hand-Painted Clay Vase',    clusterId:clusterPottery._id,   category:'Pottery & Clay Products',unitPrice:450,  unit:'piece', minOrderQty:3,  leadTimeDays:28, description:'Decorative hand-painted clay vase with natural pigments' })
  const prodDinnerSet   = await mkProd({ name:'Pottery Dinner Set (6pc)', clusterId:clusterPottery._id,   category:'Pottery & Clay Products',unitPrice:1800, unit:'set',   minOrderQty:2,  leadTimeDays:35, description:'6-piece glazed pottery dinner set, food safe' })
  const prodPlanterSet  = await mkProd({ name:'Terracotta Planter Set',   clusterId:clusterPottery._id,   category:'Pottery & Clay Products',unitPrice:380,  unit:'set',   minOrderQty:5,  leadTimeDays:21, description:'Set of 3 terracotta planters with saucers' })
  console.log('[seed] 12 products created')

  // ── 8. Bill of Materials ──────────────────────────────────────────────────
  await BillOfMaterials.create([
    // Bamboo Basket
    {
      productId: prodBasket._id,
      clusterId: clusterBamboo._id,
      laborHoursPerUnit: 1.5,
      createdBy: adminUser._id,
      materials: [
        { materialId: matBambooPoles._id, materialName: 'Raw Bamboo Poles', quantityPerUnit: 0.8, unit: 'kg', wastagePercent: 10 },
        { materialId: matCaneStrips._id,  materialName: 'Natural Cane Strips', quantityPerUnit: 0.15, unit: 'kg', wastagePercent: 5 },
        { materialId: matNatDyeBamboo._id, materialName: 'Natural Dye Assorted', quantityPerUnit: 0.02, unit: 'litre', wastagePercent: 0 },
        { materialId: matVarnish._id,     materialName: 'Bamboo Varnish', quantityPerUnit: 0.01, unit: 'litre', wastagePercent: 0 },
      ],
    },
    // Bamboo Serving Tray
    {
      productId: prodTray._id,
      clusterId: clusterBamboo._id,
      laborHoursPerUnit: 2,
      createdBy: adminUser._id,
      materials: [
        { materialId: matBambooPoles._id, materialName: 'Raw Bamboo Poles', quantityPerUnit: 1.2, unit: 'kg', wastagePercent: 8 },
        { materialId: matVarnish._id,     materialName: 'Bamboo Varnish', quantityPerUnit: 0.02, unit: 'litre', wastagePercent: 0 },
      ],
    },
    // Cane Floor Lamp
    {
      productId: prodLamp._id,
      clusterId: clusterBamboo._id,
      laborHoursPerUnit: 4,
      createdBy: adminUser._id,
      materials: [
        { materialId: matCaneStrips._id,  materialName: 'Natural Cane Strips', quantityPerUnit: 1.8, unit: 'kg', wastagePercent: 12 },
        { materialId: matVarnish._id,     materialName: 'Bamboo Varnish', quantityPerUnit: 0.05, unit: 'litre', wastagePercent: 0 },
        { materialId: matJuteTwine._id,   materialName: 'Jute Twine', quantityPerUnit: 0.1, unit: 'kg', wastagePercent: 5 },
      ],
    },
    // Bamboo Placemat Set
    {
      productId: prodPlacemat._id,
      clusterId: clusterBamboo._id,
      laborHoursPerUnit: 1,
      createdBy: adminUser._id,
      materials: [
        { materialId: matBambooPoles._id, materialName: 'Raw Bamboo Poles', quantityPerUnit: 0.5, unit: 'kg', wastagePercent: 8 },
        { materialId: matNatDyeBamboo._id, materialName: 'Natural Dye Assorted', quantityPerUnit: 0.01, unit: 'litre', wastagePercent: 0 },
      ],
    },
    // Bhavani Cotton Saree
    {
      productId: prodSaree._id,
      clusterId: clusterHandloom._id,
      laborHoursPerUnit: 8,
      createdBy: adminUser._id,
      materials: [
        { materialId: matCottonYarn._id,  materialName: 'Cotton Yarn 20s', quantityPerUnit: 0.8, unit: 'kg', wastagePercent: 8 },
        { materialId: matIndigoDye._id,   materialName: 'Indigo Natural Dye', quantityPerUnit: 0.05, unit: 'kg', wastagePercent: 5 },
        { materialId: matAlumMordant._id, materialName: 'Alum Mordant', quantityPerUnit: 0.03, unit: 'kg', wastagePercent: 2 },
      ],
    },
    // Handloom Table Runner
    {
      productId: prodTableRunner._id,
      clusterId: clusterHandloom._id,
      laborHoursPerUnit: 2.5,
      createdBy: adminUser._id,
      materials: [
        { materialId: matCottonYarn._id, materialName: 'Cotton Yarn 20s', quantityPerUnit: 0.25, unit: 'kg', wastagePercent: 6 },
      ],
    },
    // Silk-Cotton Dupatta
    {
      productId: prodDupatta._id,
      clusterId: clusterHandloom._id,
      laborHoursPerUnit: 6,
      createdBy: adminUser._id,
      materials: [
        { materialId: matSilkThread._id,  materialName: 'Pure Silk Thread', quantityPerUnit: 0.12, unit: 'kg', wastagePercent: 10 },
        { materialId: matCottonYarn._id,  materialName: 'Cotton Yarn 20s', quantityPerUnit: 0.08, unit: 'kg', wastagePercent: 5 },
        { materialId: matIndigoDye._id,   materialName: 'Indigo Natural Dye', quantityPerUnit: 0.02, unit: 'kg', wastagePercent: 3 },
      ],
    },
    // Handloom Tote Bag
    {
      productId: prodToteBag._id,
      clusterId: clusterHandloom._id,
      laborHoursPerUnit: 1,
      createdBy: adminUser._id,
      materials: [
        { materialId: matCottonYarn._id, materialName: 'Cotton Yarn 20s', quantityPerUnit: 0.18, unit: 'kg', wastagePercent: 5 },
      ],
    },
    // Terracotta Water Pot
    {
      productId: prodWaterPot._id,
      clusterId: clusterPottery._id,
      laborHoursPerUnit: 3,
      createdBy: adminUser._id,
      materials: [
        { materialId: matRedClay._id,         materialName: 'Red Clay', quantityPerUnit: 2.5, unit: 'kg', wastagePercent: 15 },
        { materialId: matTerracottaSlip._id,  materialName: 'Terracotta Slip', quantityPerUnit: 0.1, unit: 'litre', wastagePercent: 5 },
      ],
    },
    // Hand-Painted Clay Vase
    {
      productId: prodClayVase._id,
      clusterId: clusterPottery._id,
      laborHoursPerUnit: 5,
      createdBy: adminUser._id,
      materials: [
        { materialId: matWhiteKaolin._id,  materialName: 'White Kaolin Clay', quantityPerUnit: 1.5, unit: 'kg', wastagePercent: 10 },
        { materialId: matNatPigments._id,  materialName: 'Natural Pigments', quantityPerUnit: 0.08, unit: 'kg', wastagePercent: 5 },
        { materialId: matClearGlaze._id,   materialName: 'Clear Glaze', quantityPerUnit: 0.1, unit: 'litre', wastagePercent: 3 },
      ],
    },
    // Pottery Dinner Set
    {
      productId: prodDinnerSet._id,
      clusterId: clusterPottery._id,
      laborHoursPerUnit: 14,
      createdBy: adminUser._id,
      materials: [
        { materialId: matRedClay._id,        materialName: 'Red Clay', quantityPerUnit: 8, unit: 'kg', wastagePercent: 12 },
        { materialId: matWhiteKaolin._id,    materialName: 'White Kaolin Clay', quantityPerUnit: 2, unit: 'kg', wastagePercent: 10 },
        { materialId: matClearGlaze._id,     materialName: 'Clear Glaze', quantityPerUnit: 0.5, unit: 'litre', wastagePercent: 5 },
        { materialId: matNatPigments._id,    materialName: 'Natural Pigments', quantityPerUnit: 0.2, unit: 'kg', wastagePercent: 3 },
      ],
    },
    // Terracotta Planter Set
    {
      productId: prodPlanterSet._id,
      clusterId: clusterPottery._id,
      laborHoursPerUnit: 4,
      createdBy: adminUser._id,
      materials: [
        { materialId: matRedClay._id,        materialName: 'Red Clay', quantityPerUnit: 3.5, unit: 'kg', wastagePercent: 12 },
        { materialId: matTerracottaSlip._id, materialName: 'Terracotta Slip', quantityPerUnit: 0.2, unit: 'litre', wastagePercent: 5 },
      ],
    },
  ])
  console.log('[seed] 12 BOMs created')

  // ── 9. Orders ─────────────────────────────────────────────────────────────
  // Helper: build a simple single-item order
  async function createOrder(clusterId, productId, productName, qty, unitPrice, status, createdAt, deliveredAt) {
    const doc = new Order({
      customerId: customerUser._id,
      clusterId,
      items: [{ productId, productName, quantity: qty, unitPrice, totalPrice: qty * unitPrice }],
      totalAmount: qty * unitPrice,
      status,
      deadline: new Date(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000),
      deliveryAddress: 'Chennai, Tamil Nadu',
      approvedBy: adminUser._id,
      approvedAt: createdAt,
      paymentStatus: status === 'delivered' ? 'paid' : (status === 'dispatched' ? 'partial' : 'pending'),
      paymentAmount: status === 'delivered' ? qty * unitPrice : (status === 'dispatched' ? Math.round(qty * unitPrice * 0.5) : 0),
    })
    if (status === 'delivered' && deliveredAt) doc.deliveredAt = deliveredAt
    await doc.save()
    // Override createdAt to simulate past order
    await Order.findByIdAndUpdate(doc._id, { createdAt })
    return doc
  }

  // ── Demo (active) orders — one per cluster, currently in production
  const demoOrderBamboo = await createOrder(clusterBamboo._id, prodBasket._id, 'Bamboo Basket (Medium)', 500, 180, 'production', daysAgo(10))
  const demoOrderHandloom = await createOrder(clusterHandloom._id, prodSaree._id, 'Bhavani Cotton Saree', 100, 850, 'production', daysAgo(8))
  const demoOrderPottery = await createOrder(clusterPottery._id, prodClayVase._id, 'Hand-Painted Clay Vase', 50, 450, 'production', daysAgo(6))

  // ── Past orders — Bamboo (4)
  await createOrder(clusterBamboo._id, prodTray._id, 'Bamboo Serving Tray', 80, 250, 'delivered', monthsAgo(5), monthsAgo(4))
  await createOrder(clusterBamboo._id, prodLamp._id, 'Cane Floor Lamp', 30, 850, 'dispatched', monthsAgo(4))
  await createOrder(clusterBamboo._id, prodPlacemat._id, 'Bamboo Placemat Set', 100, 320, 'delivered', monthsAgo(3), monthsAgo(2))
  await createOrder(clusterBamboo._id, prodBasket._id, 'Bamboo Basket (Medium)', 200, 180, 'production', monthsAgo(1))

  // ── Past orders — Handloom (4)
  await createOrder(clusterHandloom._id, prodTableRunner._id, 'Handloom Table Runner', 150, 320, 'delivered', monthsAgo(5), monthsAgo(4))
  await createOrder(clusterHandloom._id, prodDupatta._id, 'Silk-Cotton Dupatta', 40, 1200, 'dispatched', monthsAgo(4))
  await createOrder(clusterHandloom._id, prodToteBag._id, 'Handloom Tote Bag', 300, 180, 'delivered', monthsAgo(3), monthsAgo(2))
  await createOrder(clusterHandloom._id, prodSaree._id, 'Bhavani Cotton Saree', 60, 850, 'production', monthsAgo(1))

  // ── Past orders — Pottery (4)
  await createOrder(clusterPottery._id, prodWaterPot._id, 'Terracotta Water Pot', 100, 280, 'delivered', monthsAgo(5), monthsAgo(4))
  await createOrder(clusterPottery._id, prodDinnerSet._id, 'Pottery Dinner Set (6pc)', 20, 1800, 'dispatched', monthsAgo(4))
  await createOrder(clusterPottery._id, prodPlanterSet._id, 'Terracotta Planter Set', 60, 380, 'delivered', monthsAgo(3), monthsAgo(2))
  await createOrder(clusterPottery._id, prodClayVase._id, 'Hand-Painted Clay Vase', 30, 450, 'production', monthsAgo(1))

  console.log('[seed] 15 orders created')

  // ── 10. Production Plans (for the 3 active demo orders) ───────────────────
  const planBamboo = await ProductionPlan.create({
    orderId: demoOrderBamboo._id,
    clusterId: clusterBamboo._id,
    productId: prodBasket._id,
    plannedQuantity: 500,
    completedQuantity: 175,   // ~35%
    rejectedQuantity: 5,
    startDate: daysAgo(10),
    deadline: daysAgo(-20),   // 20 days from now
    status: 'in_progress',
    supervisorId: supervisorUser._id,
    createdBy: managerUser._id,
    notes: 'Production run for bamboo baskets',
  })

  const planHandloom = await ProductionPlan.create({
    orderId: demoOrderHandloom._id,
    clusterId: clusterHandloom._id,
    productId: prodSaree._id,
    plannedQuantity: 100,
    completedQuantity: 35,    // ~35%
    rejectedQuantity: 2,
    startDate: daysAgo(8),
    deadline: daysAgo(-22),
    status: 'in_progress',
    supervisorId: managerUser2._id,
    createdBy: managerUser2._id,
    notes: 'Production run for handloom sarees',
  })

  const planPottery = await ProductionPlan.create({
    orderId: demoOrderPottery._id,
    clusterId: clusterPottery._id,
    productId: prodClayVase._id,
    plannedQuantity: 50,
    completedQuantity: 18,    // ~36%
    rejectedQuantity: 2,
    startDate: daysAgo(6),
    deadline: daysAgo(-22),
    status: 'in_progress',
    supervisorId: managerUser3._id,
    createdBy: managerUser3._id,
    notes: 'Production run for hand-painted clay vases',
  })

  console.log('[seed] 3 production plans created')

  // ── 11. Production Tasks (3 per plan) ─────────────────────────────────────
  // Bamboo plan tasks
  await ProductionTask.create([
    {
      planId: planBamboo._id,
      clusterId: clusterBamboo._id,
      artisanId: bambooArtisanDocs[0]._id,  // Murugan S
      productId: prodBasket._id,
      assignedQuantity: 180,
      completedQuantity: 65,
      status: 'in_progress',
      wageRate: 25,
      wageType: 'piece_rate',
      startDate: daysAgo(10),
      deadline: daysAgo(-20),
      assignedBy: supervisorUser._id,
    },
    {
      planId: planBamboo._id,
      clusterId: clusterBamboo._id,
      artisanId: bambooArtisanDocs[2]._id,  // Selvam R
      productId: prodBasket._id,
      assignedQuantity: 160,
      completedQuantity: 60,
      status: 'in_progress',
      wageRate: 450,
      wageType: 'daily',
      startDate: daysAgo(10),
      deadline: daysAgo(-20),
      assignedBy: supervisorUser._id,
    },
    {
      planId: planBamboo._id,
      clusterId: clusterBamboo._id,
      artisanId: bambooArtisanDocs[1]._id,  // Lakshmi D
      productId: prodBasket._id,
      assignedQuantity: 160,
      completedQuantity: 50,
      status: 'in_progress',
      wageRate: 22,
      wageType: 'piece_rate',
      startDate: daysAgo(10),
      deadline: daysAgo(-20),
      assignedBy: supervisorUser._id,
    },
  ])

  // Handloom plan tasks
  await ProductionTask.create([
    {
      planId: planHandloom._id,
      clusterId: clusterHandloom._id,
      artisanId: handloomArtisanDocs[0]._id,  // Ponni S
      productId: prodSaree._id,
      assignedQuantity: 35,
      completedQuantity: 13,
      status: 'in_progress',
      wageRate: 35,
      wageType: 'piece_rate',
      startDate: daysAgo(8),
      deadline: daysAgo(-22),
      assignedBy: managerUser2._id,
    },
    {
      planId: planHandloom._id,
      clusterId: clusterHandloom._id,
      artisanId: handloomArtisanDocs[2]._id,  // Senthil V
      productId: prodSaree._id,
      assignedQuantity: 35,
      completedQuantity: 12,
      status: 'in_progress',
      wageRate: 550,
      wageType: 'daily',
      startDate: daysAgo(8),
      deadline: daysAgo(-22),
      assignedBy: managerUser2._id,
    },
    {
      planId: planHandloom._id,
      clusterId: clusterHandloom._id,
      artisanId: handloomArtisanDocs[1]._id,  // Malar R
      productId: prodSaree._id,
      assignedQuantity: 30,
      completedQuantity: 10,
      status: 'in_progress',
      wageRate: 30,
      wageType: 'piece_rate',
      startDate: daysAgo(8),
      deadline: daysAgo(-22),
      assignedBy: managerUser2._id,
    },
  ])

  // Pottery plan tasks
  await ProductionTask.create([
    {
      planId: planPottery._id,
      clusterId: clusterPottery._id,
      artisanId: potteryArtisanDocs[0]._id,  // Chinnaraj P
      productId: prodClayVase._id,
      assignedQuantity: 18,
      completedQuantity: 7,
      status: 'in_progress',
      wageRate: 380,
      wageType: 'daily',
      startDate: daysAgo(6),
      deadline: daysAgo(-22),
      assignedBy: managerUser3._id,
    },
    {
      planId: planPottery._id,
      clusterId: clusterPottery._id,
      artisanId: potteryArtisanDocs[2]._id,  // Velu K
      productId: prodClayVase._id,
      assignedQuantity: 17,
      completedQuantity: 6,
      status: 'in_progress',
      wageRate: 420,
      wageType: 'daily',
      startDate: daysAgo(6),
      deadline: daysAgo(-22),
      assignedBy: managerUser3._id,
    },
    {
      planId: planPottery._id,
      clusterId: clusterPottery._id,
      artisanId: potteryArtisanDocs[1]._id,  // Saroja M
      productId: prodClayVase._id,
      assignedQuantity: 15,
      completedQuantity: 5,
      status: 'in_progress',
      wageRate: 28,
      wageType: 'piece_rate',
      startDate: daysAgo(6),
      deadline: daysAgo(-22),
      assignedBy: managerUser3._id,
    },
  ])

  console.log('[seed] 9 production tasks created')

  // ── 12. Quality Inspections (1 per active plan) ───────────────────────────
  await QualityInspection.create([
    {
      planId: planBamboo._id,
      clusterId: clusterBamboo._id,
      productId: prodBasket._id,
      artisanId: bambooArtisanDocs[1]._id,  // Lakshmi D — quality_inspection skill
      inspectedQuantity: 175,
      approvedQuantity: 170,   // ~97% pass
      rejectedQuantity: 5,
      reworkQuantity: 0,
      status: 'approved',
      inspectorId: supervisorUser._id,
      defects: [
        { category: 'Weaving Gap', count: 3, description: 'Gaps visible in side weaving' },
        { category: 'Uneven Finish', count: 2, description: 'Surface finish not uniform' },
      ],
      notes: 'Batch 1 inspection — acceptable quality. Minor weaving gaps noted.',
    },
    {
      planId: planHandloom._id,
      clusterId: clusterHandloom._id,
      productId: prodSaree._id,
      artisanId: handloomArtisanDocs[4]._id,  // Karthi P — quality_inspection skill
      inspectedQuantity: 35,
      approvedQuantity: 32,   // ~91% pass
      rejectedQuantity: 3,
      reworkQuantity: 0,
      status: 'approved',
      inspectorId: managerUser2._id,
      defects: [
        { category: 'Weft Inconsistency', count: 2, description: 'Weft thread density inconsistent in border' },
        { category: 'Colour Bleeding', count: 1, description: 'Minor colour bleeding at pallu edge' },
      ],
      notes: 'Batch 1 inspection — quality within acceptable range.',
    },
    {
      planId: planPottery._id,
      clusterId: clusterPottery._id,
      productId: prodClayVase._id,
      artisanId: potteryArtisanDocs[5]._id,  // Thanga S — quality_inspection skill
      inspectedQuantity: 18,
      approvedQuantity: 12,   // ~67% pass — higher rejection due to complex glazing
      rejectedQuantity: 6,
      reworkQuantity: 0,
      status: 'approved',
      inspectorId: managerUser3._id,
      defects: [
        { category: 'Surface Crack', count: 4, description: 'Hairline cracks on body after kiln firing' },
        { category: 'Glaze Defect', count: 2, description: 'Uneven glaze pooling at base' },
      ],
      notes: 'Batch 1 inspection — higher rejection for glazing issues. Review kiln temperature.',
    },
  ])
  console.log('[seed] 3 quality inspections created')

  // ── 13. Attendance (last 10 weekdays, all 20 artisans, ~80% present) ───────
  const allArtisans = [...bambooArtisanDocs, ...handloomArtisanDocs, ...potteryArtisanDocs]
  const weekdays = lastNWeekdays(10)

  const attendanceDocs = []
  for (const artisan of allArtisans) {
    const clusterId = artisan.clusterId
    for (const date of weekdays) {
      const rand = Math.random()
      let status
      if (rand < 0.80) status = 'present'
      else if (rand < 0.90) status = 'absent'
      else if (rand < 0.95) status = 'leave'
      else status = 'half_day'

      attendanceDocs.push({
        artisanId: artisan._id,
        clusterId,
        date,
        status,
        hoursWorked: status === 'present' ? 8 : (status === 'half_day' ? 4 : 0),
        markedBy: adminUser._id,
      })
    }
  }

  // Insert with duplicate-safe handling (unique index on artisanId + date)
  for (const doc of attendanceDocs) {
    await new Attendance(doc).save().catch(() => {})
  }
  console.log('[seed] Attendance records created for 20 artisans × 10 weekdays')

  // ── 14. Payments (1 paid + 1 pending per cluster) ─────────────────────────
  const now = new Date()
  const thisMonth = now.getMonth() + 1
  const thisYear = now.getFullYear()
  const lastMonth = thisMonth === 1 ? 12 : thisMonth - 1
  const lastMonthYear = thisMonth === 1 ? thisYear - 1 : thisYear

  // Bamboo
  await Payment.create([
    {
      artisanId: bambooArtisanDocs[0]._id,
      clusterId: clusterBamboo._id,
      period: { month: lastMonth, year: lastMonthYear },
      totalEarned: 3200,
      advances: 500,
      deductions: 0,
      netPayable: 2700,
      paidAmount: 2700,
      pendingBalance: 0,
      status: 'paid',
      paymentDate: daysAgo(5),
      paymentMethod: 'bank_transfer',
      transactionRef: 'TXN-KBC-001',
      processedBy: managerUser._id,
      notes: 'Monthly wage payment for Murugan S',
    },
    {
      artisanId: bambooArtisanDocs[1]._id,
      clusterId: clusterBamboo._id,
      period: { month: thisMonth, year: thisYear },
      totalEarned: 1760,
      advances: 0,
      deductions: 0,
      netPayable: 1760,
      paidAmount: 0,
      pendingBalance: 1760,
      status: 'pending',
      processedBy: managerUser._id,
      notes: 'Current month pending payment for Lakshmi D',
    },
  ])

  // Handloom
  await Payment.create([
    {
      artisanId: handloomArtisanDocs[0]._id,
      clusterId: clusterHandloom._id,
      period: { month: lastMonth, year: lastMonthYear },
      totalEarned: 4200,
      advances: 1000,
      deductions: 0,
      netPayable: 3200,
      paidAmount: 3200,
      pendingBalance: 0,
      status: 'paid',
      paymentDate: daysAgo(4),
      paymentMethod: 'upi',
      transactionRef: 'TXN-BHC-001',
      processedBy: managerUser2._id,
      notes: 'Monthly wage payment for Ponni S',
    },
    {
      artisanId: handloomArtisanDocs[2]._id,
      clusterId: clusterHandloom._id,
      period: { month: thisMonth, year: thisYear },
      totalEarned: 5500,
      advances: 0,
      deductions: 0,
      netPayable: 5500,
      paidAmount: 0,
      pendingBalance: 5500,
      status: 'pending',
      processedBy: managerUser2._id,
      notes: 'Current month pending payment for Senthil V',
    },
  ])

  // Pottery
  await Payment.create([
    {
      artisanId: potteryArtisanDocs[0]._id,
      clusterId: clusterPottery._id,
      period: { month: lastMonth, year: lastMonthYear },
      totalEarned: 7600,
      advances: 1500,
      deductions: 0,
      netPayable: 6100,
      paidAmount: 6100,
      pendingBalance: 0,
      status: 'paid',
      paymentDate: daysAgo(3),
      paymentMethod: 'bank_transfer',
      transactionRef: 'TXN-TPC-001',
      processedBy: managerUser3._id,
      notes: 'Monthly wage payment for Chinnaraj P',
    },
    {
      artisanId: potteryArtisanDocs[2]._id,
      clusterId: clusterPottery._id,
      period: { month: thisMonth, year: thisYear },
      totalEarned: 4200,
      advances: 0,
      deductions: 0,
      netPayable: 4200,
      paidAmount: 0,
      pendingBalance: 4200,
      status: 'pending',
      processedBy: managerUser3._id,
      notes: 'Current month pending payment for Velu K',
    },
  ])
  console.log('[seed] 6 payment records created')

  // ── 15. Inventory Transactions (2 stock_in + 3 stock_out per cluster) ──────
  // Bamboo cluster
  await InventoryTransaction.create([
    {
      materialId: matBambooPoles._id,
      clusterId: clusterBamboo._id,
      type: 'stock_in',
      quantity: 100,
      balanceAfter: 320,
      unitPrice: 45,
      totalValue: 4500,
      reference: 'PO-KBC-IN-001',
      notes: 'Restocking raw bamboo poles from Tamil Bamboo Traders',
      createdBy: managerUser._id,
    },
    {
      materialId: matCaneStrips._id,
      clusterId: clusterBamboo._id,
      type: 'stock_in',
      quantity: 30,
      balanceAfter: 55,
      unitPrice: 130,
      totalValue: 3900,
      reference: 'PO-KBC-IN-002',
      notes: 'Restocking natural cane strips',
      createdBy: managerUser._id,
    },
    {
      materialId: matBambooPoles._id,
      clusterId: clusterBamboo._id,
      type: 'stock_out',
      quantity: 40,
      balanceAfter: 280,
      reference: 'PP-KBC-OUT-001',
      notes: 'Issued for bamboo basket production batch 1',
      createdBy: supervisorUser._id,
    },
    {
      materialId: matNatDyeBamboo._id,
      clusterId: clusterBamboo._id,
      type: 'stock_out',
      quantity: 2,
      balanceAfter: 4,
      reference: 'PP-KBC-OUT-002',
      notes: 'Natural dye issued for dyeing process',
      createdBy: supervisorUser._id,
    },
    {
      materialId: matVarnish._id,
      clusterId: clusterBamboo._id,
      type: 'stock_out',
      quantity: 1,
      balanceAfter: 2,
      reference: 'PP-KBC-OUT-003',
      notes: 'Varnish issued for finishing bamboo trays',
      createdBy: supervisorUser._id,
    },
  ])

  // Handloom cluster
  await InventoryTransaction.create([
    {
      materialId: matCottonYarn._id,
      clusterId: clusterHandloom._id,
      type: 'stock_in',
      quantity: 50,
      balanceAfter: 120,
      unitPrice: 180,
      totalValue: 9000,
      reference: 'PO-BHC-IN-001',
      notes: 'Cotton yarn restock from Erode Cotton Yarn Traders',
      createdBy: managerUser2._id,
    },
    {
      materialId: matIndigoDye._id,
      clusterId: clusterHandloom._id,
      type: 'stock_in',
      quantity: 5,
      balanceAfter: 8,
      unitPrice: 480,
      totalValue: 2400,
      reference: 'PO-BHC-IN-002',
      notes: 'Indigo dye restock from Natural Dye Craft Co',
      createdBy: managerUser2._id,
    },
    {
      materialId: matCottonYarn._id,
      clusterId: clusterHandloom._id,
      type: 'stock_out',
      quantity: 25,
      balanceAfter: 95,
      reference: 'PP-BHC-OUT-001',
      notes: 'Cotton yarn issued for saree production batch 1',
      createdBy: managerUser2._id,
    },
    {
      materialId: matSilkThread._id,
      clusterId: clusterHandloom._id,
      type: 'stock_out',
      quantity: 3,
      balanceAfter: 12,
      reference: 'PP-BHC-OUT-002',
      notes: 'Silk thread issued for dupatta production',
      createdBy: managerUser2._id,
    },
    {
      materialId: matIndigoDye._id,
      clusterId: clusterHandloom._id,
      type: 'stock_out',
      quantity: 2,
      balanceAfter: 6,
      reference: 'PP-BHC-OUT-003',
      notes: 'Indigo dye issued for dyeing sarees',
      createdBy: managerUser2._id,
    },
  ])

  // Pottery cluster
  await InventoryTransaction.create([
    {
      materialId: matRedClay._id,
      clusterId: clusterPottery._id,
      type: 'stock_in',
      quantity: 300,
      balanceAfter: 800,
      unitPrice: 25,
      totalValue: 7500,
      reference: 'PO-TPC-IN-001',
      notes: 'Red clay restock from Thanjavur Clay Suppliers',
      createdBy: managerUser3._id,
    },
    {
      materialId: matClearGlaze._id,
      clusterId: clusterPottery._id,
      type: 'stock_in',
      quantity: 10,
      balanceAfter: 18,
      unitPrice: 420,
      totalValue: 4200,
      reference: 'PO-TPC-IN-002',
      notes: 'Clear glaze restock from Pottery Glaze & Pigments',
      createdBy: managerUser3._id,
    },
    {
      materialId: matRedClay._id,
      clusterId: clusterPottery._id,
      type: 'stock_out',
      quantity: 45,
      balanceAfter: 755,
      reference: 'PP-TPC-OUT-001',
      notes: 'Red clay issued for water pot and planter production',
      createdBy: managerUser3._id,
    },
    {
      materialId: matWhiteKaolin._id,
      clusterId: clusterPottery._id,
      type: 'stock_out',
      quantity: 15,
      balanceAfter: 185,
      reference: 'PP-TPC-OUT-002',
      notes: 'White kaolin issued for clay vase production',
      createdBy: managerUser3._id,
    },
    {
      materialId: matNatPigments._id,
      clusterId: clusterPottery._id,
      type: 'stock_out',
      quantity: 2,
      balanceAfter: 10,
      reference: 'PP-TPC-OUT-003',
      notes: 'Natural pigments issued for hand-painting vases',
      createdBy: managerUser3._id,
    },
  ])
  console.log('[seed] 15 inventory transactions created (2 stock_in + 3 stock_out × 3 clusters)')

  // ── Done ──────────────────────────────────────────────────────────────────
  await mongoose.disconnect()

  console.log('')
  console.log('[seed] Completed successfully!')
  console.log('[seed] Login Accounts:')
  console.log('  Super Admin:     admin@gramvikas.ai / Admin@123')
  console.log('  Manager C1:      manager@gramvikas.ai / Manager@123')
  console.log('  Manager C2:      manager2@gramvikas.ai / Manager@123')
  console.log('  Manager C3:      manager3@gramvikas.ai / Manager@123')
  console.log('  Supervisor:      supervisor@gramvikas.ai / Super@123')
  console.log('  Artisan:         artisan@gramvikas.ai / Artisan@123')
  console.log('  Customer:        customer@gramvikas.ai / Customer@123')
  console.log('[seed] 3 clusters, 6 categories, 20 artisans, 12 products, 15 materials')
}

seed().catch(e => {
  console.error('[seed] FAILED:', e)
  process.exit(1)
})
