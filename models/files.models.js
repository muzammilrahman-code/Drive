import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
    path: {
        type: String,
        required: [true, 'Path is required']
    },
    originalname: {
        type: String,
        required: [true, 'Originalname is required']
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,    
        ref: 'user',         // collection name
        required: [true, 'User is required']
    },
    size: {
         type: Number, // in bytes
         required: true,
},

})

const file = mongoose.model('file', fileSchema)

export default file