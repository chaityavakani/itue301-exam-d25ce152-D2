require('dotenv').config();
const connectDatabase = require('./config/db');
const Hub = require('./models/Hub');

const hubs = [
  { name: 'Anand Central Hub', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad West Hub', city: 'Ahmedabad', pincode: '380015', isOperational: true },
  { name: 'Surat Ring Hub', city: 'Surat', pincode: '395007', isOperational: false },
];

async function seedHubs() {
  await connectDatabase();
  await Hub.bulkWrite(
    hubs.map((hub) => ({
      updateOne: {
        filter: { name: hub.name, city: hub.city },
        update: { $set: hub },
        upsert: true,
      },
    })),
  );
  console.log(`[SEED] Ensured ${hubs.length} hubs exist.`);
  await Hub.db.close();
}

seedHubs().catch(async (error) => {
  console.error('[SEED] Failed to seed hubs:', error.message);
  await Hub.db.close();
  process.exitCode = 1;
});
