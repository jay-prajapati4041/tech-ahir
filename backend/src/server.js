const app = require('./app');
const env = require('./config/env');
const { connectDb } = require('./config/db');

async function start() {
  await connectDb();
  app.listen(env.port, () => {
    console.log(`Digital wallet API listening on port ${env.port}`);
  });
}

start().catch((error) => {
  console.error('Unable to start server:', error.message);
  process.exit(1);
});

