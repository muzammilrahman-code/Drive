import express from 'express';
import authMiddleware from '../middlewares/auth.js'
import multer from 'multer';
import { supabase } from '../supabaseClient.js';
import fileModel from '../models/files.models.js'
import mongoose from 'mongoose'

const router = express.Router();

// Memory storage for handling file uploads
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Home route (renders home.ejs)
 */
router.get('/home', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    if (!userId) {
      return res.status(401).send('User ID missing in token');
    }

    console.log('User ID:', userId);

    const userFiles = await fileModel.find({
      user: new mongoose.Types.ObjectId(userId)
    });

    console.log('Files:', userFiles);

    res.render('home', { files: userFiles });
  } catch (error) {
    console.error('Home route error:', error);
    res.status(500).send('Server error');
  }
});

/**
 * Handle file upload to Supabase Storage
 */
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Upload to Supabase
    const filePath = `uploads/${Date.now()}_${file.originalname}`;

    const { data, error } = await supabase.storage
      .from('drive-files') // bucket name
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return res.status(500).json({ message: 'Upload failed' });
    }

    const fileSizeInBytes = Buffer.byteLength(file.buffer);
    console.log("File size:", fileSizeInBytes);

    // Now save the file info to MongoDB
    const newFile = await fileModel.create({
      path: filePath, // Use Supabase file path
      originalname: file.originalname,
      size: fileSizeInBytes,
      user: req.user.userId,
    });

    res.status(200).json({ 
      message: 'File uploaded successfully!', 
      file: newFile 
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Server error during upload' });
  }
  
});

/**
 * Delete file route - Fixed the route definition
 */
router.post('/delete/:fileId', authMiddleware, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Validate fileId format
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).json({ message: 'Invalid file ID' });
    }

    const file = await fileModel.findById(fileId);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Check if file belongs to the user
    if (file.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Delete from Supabase
    const { error: supabaseError } = await supabase.storage
      .from('drive-files')
      .remove([file.path]);

    if (supabaseError) {
      console.error('Supabase delete error:', supabaseError);
      return res.status(500).json({ message: 'Supabase delete failed' });
    }

    // Delete from MongoDB
    await fileModel.findByIdAndDelete(fileId);

    res.json({ 
      success: true, 
      message: 'File deleted successfully' 
    });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Server error during deletion' });
  }
});

/**
 * Download file route - Fixed the route definition
 */
router.get('/download/:fileId', authMiddleware, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Validate fileId format
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      return res.status(400).send('Invalid file ID');
    }

    const file = await fileModel.findById(fileId);

    if (!file) {
      return res.status(404).send('File not found');
    }

    // Check if file belongs to the user
    if (file.user.toString() !== req.user.userId) {
      return res.status(403).send('Unauthorized');
    }

    // Generate signed URL valid for 60 seconds
    const { data, error } = await supabase.storage
      .from('drive-files')
      .createSignedUrl(file.path, 60); // 60 seconds

    if (error) {
      console.error('Signed URL error:', error);
      return res.status(500).send('Could not generate download link');
    }

    // Redirect to signed URL (auto-download)
    return res.redirect(data.signedUrl);

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).send('Internal Server Error');
  }
});

export default router;