
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';


// Load environment variables
dotenv.config();

// Import your routes
import indexRoutes from './routes/index.routes.js';  
import userRoutes from './routes/user.routes.js';    

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Set view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Root route
app.get('/', (req, res) => {
    if (req.cookies.token) {
        res.redirect('/home');
    } else {
        res.redirect('/user/login');
    }
});

// Routes - These must come BEFORE error handlers
app.use('/user', userRoutes);  
app.use('/', indexRoutes);     

// ⚠️ CRITICAL: Error handlers must be LAST!
// 404 handler - catches all unmatched routes
app.use((req, res) => {
    res.status(404).render('error', {
        title: 'Page Not Found',
        message: "The page you're looking for doesn't exist.",
        statusCode: 404,
        requestUrl: req.originalUrl
    });
});

// Error handler - catches all errors thrown by routes above
app.use((error, req, res, next) => {
    console.error('Server Error:', error);
    res.status(500).render('error', {
        title: 'Server Error',
        message: 'Something went wrong on our end.',
        statusCode: 500,
        requestUrl: null
    });
});



mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log(' MongoDB Atlas connected');
}).catch((err) => {
  console.error(' MongoDB Atlas connection error:', err.message);
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Visit: http://localhost:${PORT}`);
});

export default app;