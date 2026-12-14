import React, { useState, useEffect } from "react";
import "../styles/App.css";
import "../styles/bootstrap.min.css";
import { movies, slots, seats } from "./data";

const createEmptySeats = () => {
  const result = {};
  seats.forEach((seat) => {
    result[seat] = 0;
  });
  return result;
};

const getInitialMovie = () => {
  try {
    return localStorage.getItem("movie") || "";
  } catch (e) {
    return "";
  }
};

const getInitialSlot = () => {
  try {
    return localStorage.getItem("slot") || "";
  } catch (e) {
    return "";
  }
};

const getInitialSeats = () => {
  const empty = createEmptySeats();
  try {
    const saved = localStorage.getItem("seats");
    if (!saved) return empty;
    const parsed = JSON.parse(saved);
    if (parsed && typeof parsed === "object") {
      seats.forEach((seat) => {
        empty[seat] = Math.max(0, parseInt(parsed[seat], 10) || 0);
      });
    }
    return empty;
  } catch (e) {
    return empty;
  }
};

const App = () => {
  const [movie, setMovie] = useState(getInitialMovie);
  const [slot, setSlot] = useState(getInitialSlot);
  const [selectedSeats, setSelectedSeats] = useState(getInitialSeats);
  const [lastBooking, setLastBooking] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchLastBooking = async () => {
      try {
        const response = await fetch("/api/booking");
        if (!response.ok) {
          return;
        }
        const data = await response.json();
        if (data && data.movie) {
          setLastBooking(data);
        } else {
          setLastBooking(null);
        }
      } catch (error) {
        console.error("Failed to fetch last booking:", error);
      }
    };

    fetchLastBooking();
  }, []);

  const handleMovieSelect = (selectedMovie) => {
    setMovie(selectedMovie);
    setMessage("");
    localStorage.setItem("movie", selectedMovie);
  };

  const handleSlotSelect = (selectedSlot) => {
    setSlot(selectedSlot);
    setMessage("");
    localStorage.setItem("slot", selectedSlot);
  };

  const handleSeatChange = (seat, value) => {
    const count = Math.max(0, parseInt(value, 10) || 0);
    setSelectedSeats((prev) => {
      const updated = {
        ...prev,
        [seat]: count,
      };
      localStorage.setItem("seats", JSON.stringify(updated));
      return updated;
    });
    setMessage("");
  };

  const totalTickets = Object.values(selectedSeats).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );

  const handleBooking = async () => {
    if (!movie) {
      setMessage("Please select a movie.");
      return;
    }

    if (!slot) {
      setMessage("Please select a time slot.");
      return;
    }

    if (totalTickets <= 0) {
      setMessage("Please select at least one seat.");
      return;
    }

    setLoading(true);
    setMessage("");

    const bookingDetails = {
      movie,
      seats: { ...selectedSeats },
      slot,
    };

    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingDetails),
      });

      if (response.status === 200) {
        // Update last booking directly without making another GET request
        setLastBooking(bookingDetails);

        // Clear all selections and localStorage
        const emptySeats = createEmptySeats();
        setMovie("");
        setSlot("");
        setSelectedSeats(emptySeats);
        localStorage.removeItem("movie");
        localStorage.removeItem("slot");
        localStorage.removeItem("seats");
      } else {
        setMessage("Booking failed. Please try again.");
      }
    } catch (error) {
      console.error("Booking error:", error);
      setMessage("Unable to book tickets. Please check the backend server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-3">
      <h3 className="mb-3">Book that show!!</h3>

      <div className="row">
        <div className="col-md-8">
          <div className="movie-row">
            <h4>Select A Movie</h4>
            {movies.map((item) => (
              <div
                key={item}
                className={
                  movie === item
                    ? "movie-column movie-column-selected"
                    : "movie-column"
                }
                onClick={() => handleMovieSelect(item)}
              >
                <h6>{item}</h6>
              </div>
            ))}
          </div>

          <div className="slot-row">
            <h4>Select a Time slot</h4>
            {slots.map((time) => (
              <div
                key={time}
                className={
                  slot === time
                    ? "slot-column slot-column-selected"
                    : "slot-column"
                }
                onClick={() => handleSlotSelect(time)}
              >
                <h6>{time}</h6>
              </div>
            ))}
          </div>

          <div className="seat-row">
            <h4>Select the seats</h4>
            {seats.map((seat) => (
              <div
                key={seat}
                className={
                  selectedSeats[seat] > 0
                    ? "seat-column seat-column-selected"
                    : "seat-column"
                }
              >
                <h6>Type {seat}</h6>
                <input
                  id={`seat-${seat}`}
                  type="number"
                  min="0"
                  max="30"
                  name={seat}
                  value={selectedSeats[seat]}
                  onChange={(e) => handleSeatChange(seat, e.target.value)}
                />
              </div>
            ))}
          </div>

          <div className="book-button">
            <button type="button" onClick={handleBooking} disabled={loading}>
              {loading ? "Booking..." : "Book Now"}
            </button>
          </div>

          {message && (
            <p className="text-danger mt-2" role="status">
              {message}
            </p>
          )}
        </div>

        <div className="col-md-4">
          <div className="last-order">
            <h4>Last Booking Details:</h4>
            {lastBooking && lastBooking.movie ? (
              <div>
                <p className="mb-1">
                  <strong>seats:</strong>
                </p>
                {seats.map((seat) => (
                  <p key={seat} className="mb-0">
                    <strong>{seat}:</strong>{" "}
                    {lastBooking.seats &&
                    lastBooking.seats[seat] !== undefined
                      ? lastBooking.seats[seat]
                      : 0}
                  </p>
                ))}
                <p className="mb-0 mt-1">
                  <strong>slot:</strong> {lastBooking.slot}
                </p>
                <p className="mb-0">
                  <strong>movie:</strong> {lastBooking.movie}
                </p>
              </div>
            ) : (
              <p>no previous booking found</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
