import dotenv from 'dotenv';
import connectDB from './config/db.js';
import app from './app.js';

// Load environment variables (.env overrides shell defaults)
dotenv.config({ override: true });

// Connect to Database
connectDB();

const PORT = (process.env.PORT && process.env.PORT !== '3000') ? process.env.PORT : 5051;
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});