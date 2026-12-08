require('dotenv').config();
require('./listeners/notificationListener');
const app = require('./app');
const connectDatabase = require('./config/db');

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Set it in backend/.env.');
  }
  await connectDatabase();
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => {
    console.log(`[SERVER] SwiftParcel API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('[SERVER] Startup failed:', error.message);
  process.exitCode = 1;
});
