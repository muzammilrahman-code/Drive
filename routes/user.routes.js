import express from 'express'
import { body, validationResult } from 'express-validator';
import user from '../models/user.models.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken';

const router = express.Router();

router.get('/register', (req, res) => {
    res.render("register")
})

router.get('/login', (req, res) => {
    res.render("login")
})

router.post('/register',
    body('email').trim().isEmail().isLength({ min: 13 }),
    body('password').trim().isLength({ min: 5}),
    body('username').trim().isLength({ min: 3}),
    async (req, res) => {
        const error = validationResult(req);
        if(!error.isEmpty()) {
            return res.status(400).json({
                error: error.array(),
                message: 'invalid data'
            })
        }

        const {username, email, password} = req.body

        // Check if user already exists
        const existingUser = await user.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                message: 'User already exists with this email'
            });
        }

        const hashPassword = await bcrypt.hash(password, 10)
        const newUser = await user.create({
            username,
            email, 
            password: hashPassword
        })

        // Create token and redirect to login
        res.json({ 
            message: 'User created successfully',
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email
            }
        });
})

router.post('/login',
    body('email').trim().isEmail().isLength({ min: 13}),
    body('password').trim().isLength({ min: 5 }),
     async (req, res) => {

        const errors = validationResult(req);

        if(!errors.isEmpty()){
            return res.status(400).json({
                error: errors.array(),
                message: 'Invalid data'
            })
        }

        const {email, password} = req.body;

        const users = await user.findOne({
            email
        })

        if(!users) {
            return res.status(400).json({
                message: 'email or password is incorrect'
            })
        }

        const isMatch = await bcrypt.compare(password, users.password)

        if(!isMatch) {
            return res.status(400).json({
                message: 'email or password is incorrect'
            })
        }

        const token = jwt.sign({
            userId: users._id,
            email: users.email,
            username: users.username
        },
            process.env.JWT_SECRET,
        )
        
        res.cookie('token', token)

        // Redirect to home page after successful login
        res.redirect('/home');
    }
)

// Add logout route
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/user/login');
});

// Add a route to handle GET requests to logout (for direct navigation)
router.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/user/login');
});

export default router