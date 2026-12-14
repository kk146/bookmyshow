const mongodb = require('mongodb');

const mongoURI = process.env.MONGO_URI || "mongodb://localhost:27017/bookMovie";

let mongoose = require('mongoose');
const { bookMovieSchema } = require('./schema');

if (process.env.MONGO_URI || !process.env.VERCEL) {
    mongoose.connect(mongoURI, { useNewUrlParser: true, useUnifiedTopology: true })
        .then(() => { console.log("connection established with mongodb server online"); })
        .catch(err => {
            console.log("error while connection", err);
        });
}

let collection_connection = mongoose.model('bookmovietickets', bookMovieSchema);

exports.connection = collection_connection;
