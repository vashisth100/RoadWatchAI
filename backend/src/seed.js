/**
 * Seed script — run with:  node seed.js
 * Requires MongoDB running locally or MONGODB_URI set in env
 */
const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env.example' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/roadwatch';

const reportSchema = new mongoose.Schema({
  imageUrl: String, location: { name: String, lat: Number, lng: Number },
  type: String, severity: String, riskScore: Number, confidence: Number,
  status: String, reporter: String, detections: Array,
  createdAt: Date, updatedAt: Date,
});
const Report = mongoose.model('Report', reportSchema);

const SEED = [
  { imageUrl:"/uploads/demo1.jpg", location:{name:"MG Road, Delhi",lat:28.6139,lng:77.2090}, type:"Pothole", severity:"high",   riskScore:87, confidence:0.94, status:"Reported",    reporter:"Arjun S.",  detections:[{label:"pothole",confidence:0.94,bbox:[40,60,200,160],severity:"high"}]   },
  { imageUrl:"/uploads/demo2.jpg", location:{name:"Ring Road",      lat:28.6200,lng:77.2150}, type:"Crack",   severity:"medium", riskScore:52, confidence:0.81, status:"In Progress", reporter:"Priya M.",  detections:[{label:"crack",  confidence:0.81,bbox:[80,40,260,110],severity:"medium"}] },
  { imageUrl:"/uploads/demo3.jpg", location:{name:"NH-48, Delhi",   lat:28.6300,lng:77.2200}, type:"Pothole", severity:"high",   riskScore:91, confidence:0.97, status:"Reported",    reporter:"Sneha R.",  detections:[{label:"pothole",confidence:0.97,bbox:[30,50,210,170],severity:"high"}]   },
  { imageUrl:"/uploads/demo4.jpg", location:{name:"Outer Ring Rd",  lat:28.6050,lng:77.2250}, type:"Crack",   severity:"high",   riskScore:74, confidence:0.89, status:"In Progress", reporter:"Vikram P.", detections:[{label:"crack",  confidence:0.89,bbox:[60,30,280,120],severity:"high"}]   },
  { imageUrl:"/uploads/demo5.jpg", location:{name:"Lajpat Nagar",   lat:28.6080,lng:77.2030}, type:"Pothole", severity:"low",    riskScore:23, confidence:0.76, status:"Resolved",    reporter:"Rahul K.",  detections:[{label:"pothole",confidence:0.76,bbox:[50,70,190,150],severity:"low"}]    },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  await Report.deleteMany({});
  await Report.insertMany(SEED.map(r => ({ ...r, createdAt: new Date(), updatedAt: new Date() })));
  console.log(`✅ Seeded ${SEED.length} reports`);
  process.exit(0);
}
seed().catch(e => { console.error(e); process.exit(1); });
