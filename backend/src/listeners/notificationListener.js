const parcelEvents = require('../events/parcelEvents');

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function sendSimulatedSms(parcel) {
  const timestamp = new Date().toISOString();
  console.log(`[NOTIFY] start ${timestamp} trackingId=${parcel.trackingId}`);
  await delay(2000);
  console.log(
    `[NOTIFY] done ${new Date().toISOString()} trackingId=${parcel.trackingId}`,
  );
}

parcelEvents.on('parcel-booked', (parcel) => {
  sendSimulatedSms(parcel).catch((error) => {
    console.error('[NOTIFY] listener failed:', error.name || 'Unknown error');
  });
});
