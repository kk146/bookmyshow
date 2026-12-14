const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();
const bodyParser = require("body-parser");
const port = process.env.PORT || 8080;
const { connection } = require("./connector");
const cors = require("cors");

app.use(cors());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// In-memory fallback only when deployed on Vercel without MONGO_URI configured yet
const useMemoryFallback = Boolean(process.env.VERCEL && !process.env.MONGO_URI);
let memoryLastBooking = null;

// POST /api/booking - Create a new movie booking
app.post("/api/booking", async (req, res) => {
  try {
    const { movie, seats, slot } = req.body;

    if (!movie || !slot || !seats) {
      return res.status(400).json({
        message: "Please provide movie, slot, and seats.",
      });
    }

    const seatValues = Object.values(seats).map((val) => Number(val) || 0);
    const totalSeats = seatValues.reduce((sum, count) => sum + count, 0);

    if (totalSeats <= 0) {
      return res.status(400).json({
        message: "Please select at least one seat.",
      });
    }

    const bookingData = {
      movie,
      slot,
      seats: {
        A1: Number(seats.A1) || 0,
        A2: Number(seats.A2) || 0,
        A3: Number(seats.A3) || 0,
        A4: Number(seats.A4) || 0,
        D1: Number(seats.D1) || 0,
        D2: Number(seats.D2) || 0,
      },
    };

    if (useMemoryFallback) {
      memoryLastBooking = bookingData;
      return res.status(200).json({
        movie: bookingData.movie,
        seats: bookingData.seats,
        slot: bookingData.slot,
      });
    }

    const newBooking = new connection(bookingData);
    const savedBooking = await newBooking.save();

    return res.status(200).json({
      movie: savedBooking.movie,
      seats: savedBooking.seats,
      slot: savedBooking.slot,
    });
  } catch (err) {
    console.error("Error creating booking:", err);
    return res.status(500).json({
      message: "Internal server error while creating booking.",
    });
  }
});

// GET /api/booking - Retrieve the most recent booking
app.get("/api/booking", async (req, res) => {
  try {
    if (useMemoryFallback) {
      if (!memoryLastBooking) {
        return res.status(200).json({ message: "no previous booking found" });
      }
      return res.status(200).json({
        movie: memoryLastBooking.movie,
        seats: memoryLastBooking.seats,
        slot: memoryLastBooking.slot,
      });
    }

    const lastBooking = await connection.findOne().sort({ _id: -1 }).lean();

    if (!lastBooking) {
      return res.status(200).json({ message: "no previous booking found" });
    }

    return res.status(200).json({
      movie: lastBooking.movie,
      seats: lastBooking.seats,
      slot: lastBooking.slot,
    });
  } catch (err) {
    console.error("Error fetching last booking:", err);
    return res.status(500).json({
      message: "Internal server error while fetching last booking.",
    });
  }
});

// Serve built React frontend when running standalone Node server (e.g. Render)
const clientDistPath = path.join(__dirname, "client", "dist");
if (!process.env.VERCEL && fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get("/", (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

if (!process.env.VERCEL && require.main === module) {
  app.listen(port, () => console.log(`App listening on port ${port}!`));
}

module.exports = app;
