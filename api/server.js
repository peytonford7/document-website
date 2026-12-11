import dotenv from 'dotenv';
import https from 'https';
import fs from 'fs';
import mongoose from 'mongoose';
import app from './app.js';

dotenv.config({ path: './.env' });

const sslOptions = {
    key: fs.readFileSync('./certs/key.pem'),
    cert: fs.readFileSync('./certs/cert.pem'),
};

try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
} catch (error) {
    console.error('Failed to connect to MongoDB.', error);
}

const port = process.env.PORT || 3000;

https.createServer(sslOptions, app).listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
