// Starting point of the backend. Run it with:  npm run dev
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import contactRoutes from './routes/contactRoutes.js';

dotenv.config({ quiet: true }); // copies the values in server/.env into process.env

const app = express();

// Middleware that runs for every request
app.use(cors()); // lets the React app (port 5173) call this API (port 5000)
app.use(express.json()); // turns the JSON body of a request into req.body

// Routes: each group of URLs has its own file in the routes folder
app.get('/', (req, res) => res.json({ message: 'Cleaning services API is running' }));
app.use('/api/auth', authRoutes); // register, login, my profile
app.use('/api/services', serviceRoutes); // feature 1: services
app.use('/api/contact', contactRoutes); // feature 2: contact messages

// Error handler. Express 5 sends every error thrown inside a route to this function.
// It must have 4 parameters, so Express knows it is the error handler.
app.use((err, req, res, next) => {
  // A rule in the Mongoose model failed, for example a required field is empty
  if (err.name === 'ValidationError') {
    const firstProblem = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstProblem.message });
  }
  // The id in the URL is not a valid MongoDB id
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

// Connect to MongoDB first, then start the server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => console.error('Could not connect to MongoDB:', err.message));
